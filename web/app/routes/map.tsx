import { useState, useEffect, useMemo } from "react";
import { useLoaderData, useSearchParams, useNavigate, redirect, Outlet } from "react-router";
import type { Route } from "./+types/map";
import type { EquipmentType, POI, BackendEquipment } from "~/components/map/types";
import { API_BASE_URL } from "~/components/map/constants";
import { SearchBar } from "~/components/map/SearchBar";
import { ConfirmationPopup } from "~/components/map/ConfirmationPopup";
import { searchOSMFeatures, formatSearchResults, extractCoordinates } from "~/components/map/utils/searchHelpers";
import { PlacementModeButton } from "~/components/map/PlacementModeButton";
import { PlacementIndicator } from "~/components/map/PlacementIndicator";
import { MapClient } from "~/components/map/MapClient";
import { MapControls } from "~/components/map/MapControls";
import { ExportModal } from "~/components/export/ExportModal";
import { DeadlinesPanel } from "~/components/map/DeadlinesPanel";
import { SideMenu } from "~/components/map/SideMenu";
import { EquipmentTypeFilter } from "~/components/map/EquipmentTypeFilter";
import { Filter } from "lucide-react";
import { EventHeader } from "~/components/shared/EventHeader";

export function meta() {
    return [
        { title: "Stras' Flow" },
        { name: "description", content: "Planification d'événements à Strasbourg" },
    ];
}

// Loader
export async function loader() {
    const [typesRes, poisRes, equipmentsRes, eventsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/types`),
        fetch(`${API_BASE_URL}/points`),
        fetch(`${API_BASE_URL}/equipments`),
        fetch(`${API_BASE_URL}/events`)
    ]);

    return {
        equipmentTypes: typesRes.ok ? await typesRes.json() : [],
        pois: poisRes.ok ? await poisRes.json() : [],
        equipments: equipmentsRes.ok ? await equipmentsRes.json() : [],
        events: eventsRes.ok ? await eventsRes.json() : [],
        osmFeatures: null // Sera chargé côté client
    };
}

// ClientLoader pour l'auth check (s'exécute après le loader serveur)
export async function clientLoader({ serverLoader }: { serverLoader: () => Promise<any> }) {
    // Vérifier l'authentification côté client
    if (typeof window !== 'undefined' && sessionStorage.getItem('authenticated') !== 'true') {
        throw redirect("/");
    }
    
    // Retourner les données du loader serveur
    return serverLoader();
}

// Action
export async function action({ request }: Route.ActionArgs) {
    const formData = await request.formData();
    const intent = formData.get("intent");
    const url = new URL(request.url);

    if (intent === "search") {
        const searchTerm = formData.get("search") as string;
        url.searchParams.set("search", searchTerm);
        url.searchParams.set("searchTrigger", Date.now().toString());
        return redirect(url.pathname + url.search);
    }

    if (intent === "delete-event") {
        const eventId = formData.get("eventId");
        if (!eventId) {
            throw new Error("ID d'événement manquant");
        }

        const response = await fetch(`${API_BASE_URL}/events/${eventId}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error("Erreur lors de la suppression de l'événement");
        }

        // Rediriger vers /map en nettoyant l'eventId si nécessaire
        // React Router revalidera automatiquement le loader
        const currentEventId = url.searchParams.get("eventId");
        if (currentEventId === eventId) {
            // L'événement supprimé était sélectionné, on désélectionne
            return redirect("/map");
        }
        // Sinon, garder les autres paramètres
        return redirect(url.pathname + url.search);
    }

    if (intent === "expand-geometry") {
        const eventId = formData.get("eventId");
        const pointLng = parseFloat(formData.get("pointLng") as string);
        const pointLat = parseFloat(formData.get("pointLat") as string);

        if (!eventId || isNaN(pointLng) || isNaN(pointLat)) {
            throw new Error("Données invalides pour l'extension de géométrie");
        }

        // Récupérer l'événement et ses géométries
        const eventResponse = await fetch(`${API_BASE_URL}/events/${eventId}`);
        if (!eventResponse.ok) {
            throw new Error("Événement non trouvé");
        }
        const event = await eventResponse.json();

        if (!event.geometries || event.geometries.length === 0) {
            throw new Error("L'événement n'a pas de géométrie à étendre");
        }

        // Étendre la première géométrie en ajoutant le point
        const geometry = event.geometries[0];
        if (geometry.coordinates.type === 'Polygon' && geometry.coordinates.coordinates[0]) {
            // Créer une copie des coordonnées et enlever le point de fermeture
            const coords = [...geometry.coordinates.coordinates[0]];
            coords.pop(); // Enlever le dernier point (fermeture)
            
            // Calculer le centroïde du polygone existant
            const centroidLng = coords.reduce((sum, c) => sum + c[0], 0) / coords.length;
            const centroidLat = coords.reduce((sum, c) => sum + c[1], 0) / coords.length;
            
            // Calculer l'angle de chaque point par rapport au centroïde
            const pointsWithAngles = coords.map(([lng, lat]) => ({
                lng,
                lat,
                angle: Math.atan2(lat - centroidLat, lng - centroidLng)
            }));
            
            // Ajouter le nouveau point avec son angle
            const newAngle = Math.atan2(pointLat - centroidLat, pointLng - centroidLng);
            pointsWithAngles.push({ lng: pointLng, lat: pointLat, angle: newAngle });
            
            // Trier les points par angle pour maintenir l'ordre du polygone
            pointsWithAngles.sort((a, b) => a.angle - b.angle);
            
            // Reconstruire les coordonnées triées
            const sortedCoords = pointsWithAngles.map(p => [p.lng, p.lat]);
            
            // Ajouter le point de fermeture (identique au premier)
            sortedCoords.push(sortedCoords[0]);
            
            // Mettre à jour la géométrie avec les nouvelles coordonnées
            const updatedData = {
                ...geometry.coordinates,
                coordinates: [sortedCoords]
            };
            
            const updateResponse = await fetch(`${API_BASE_URL}/geometries/${geometry.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    coordinates: updatedData
                })
            });

            if (!updateResponse.ok) {
                throw new Error("Erreur lors de la mise à jour de la géométrie");
            }
        }

        // Rediriger vers la création du POI avec les coordonnées
        // Le loader sera automatiquement revalidé après cette action
        const params = new URLSearchParams(url.searchParams);
        params.set('mode', 'placement');
        params.set('eventId', String(eventId));
        params.set('lat', String(pointLat));
        params.set('lon', String(pointLng));
        return redirect(`/map/poi/new?${params}`);
    }

    if (intent === "create-equipment") {
        // Validation: éléments doit être >= 1
        const elements = parseInt(formData.get("elements") as string);
        const elementLength = formData.get("elementLength") ? parseFloat(formData.get("elementLength") as string) : null;
        const typeId = parseInt(formData.get("typeId") as string);
        const poiId = parseInt(formData.get("poiId") as string);
        const lat = parseFloat(formData.get("lat") as string);
        const lon = parseFloat(formData.get("lon") as string);
        
        if (isNaN(elements) || elements < 1) {
            throw new Error("Le nombre d'éléments doit être au moins 1");
        }
        
        if (elements > 10000) {
            throw new Error("Le nombre d'éléments ne peut pas dépasser 10000");
        }
        
        if (isNaN(typeId) || isNaN(poiId)) {
            throw new Error("Paramètres invalides");
        }
        
        if (isNaN(lat) || isNaN(lon)) {
            throw new Error("Coordonnées invalides");
        }
        
        // Récupérer les infos du POI pour centrer la carte
        const poiResponse = await fetch(`${API_BASE_URL}/points/${poiId}`);
        const poi = poiResponse.ok ? await poiResponse.json() : null;

        const equipmentResponse = await fetch(`${API_BASE_URL}/equipments`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                typeId: typeId,
                poiId: poiId,
                elements: elements,
                elementLength: elementLength,
                lat: lat,
                lon: lon
            })
        });

        if (!equipmentResponse.ok) {
            const errorText = await equipmentResponse.text();
            console.error("Erreur API equipments:", errorText);
            throw new Error(`Erreur lors de la création de l'équipement: ${equipmentResponse.status}`);
        }

        const params = new URLSearchParams(url.searchParams);
        params.set("modal", "confirm");
        // Préserver les coordonnées du POI pour ne pas recentrer la carte
        if (poi) {
            params.set("poiLat", poi.lat.toString());
            params.set("poiLon", poi.lon.toString());
        }
        params.delete("poiId");
        params.delete("eqType");
        params.delete("eqElements");
        params.delete("eqLength");
        params.delete("mode");

        return redirect(`/map?${params}`);
    }

    if (intent === "map-click") {
        const lat = parseFloat(formData.get("lat") as string);
        const lon = parseFloat(formData.get("lon") as string);

        const params = new URLSearchParams(url.searchParams);
        params.set("lat", lat.toString());
        params.set("lon", lon.toString());

        return redirect(`/map/poi/new?${params}`);
    }

    if (intent === "generate-pdf") {
        // La génération PDF se fait côté client
        // On ajoute juste un flag dans l'URL pour indiquer la génération
        const params = new URLSearchParams(url.searchParams);
        params.set("pdfGenerating", "true");
        return redirect(`/map?${params}`);
    }

    return null;
}

export const ssr = false;

export default function MapView() {
    const { equipmentTypes, pois, equipments, events } = useLoaderData<typeof clientLoader>();
    const [searchParams, setSearchParams] = useSearchParams();

    // État Leaflet (nécessaire pour DOM)
    const [map, setMap] = useState<any>(null);
    const [osmFeatures, setOsmFeatures] = useState<any>(null);
    
    // État du menu déployé
    const [isMenuExpanded, setIsMenuExpanded] = useState(false);

    // État de l'indicateur de placement
    const [showSuccessIndicator, setShowSuccessIndicator] = useState(false);

    // État du filtre de types d'équipements
    const [showTypeFilter, setShowTypeFilter] = useState(false);
    const [selectedTypeIds, setSelectedTypeIds] = useState<number[]>(
        equipmentTypes.map((t: EquipmentType) => t.id) // Tous sélectionnés par défaut
    );

    // État de l'événement sélectionné - persister dans sessionStorage
    const selectedEventId = useMemo(() => {
        if (typeof window === 'undefined') return null; // SSR safe
        
        const urlEventId = searchParams.get("eventId");
        if (urlEventId) {
            const eventId = Number(urlEventId);
            sessionStorage.setItem('selectedEventId', eventId.toString());
            return eventId;
        }
        // Restaurer depuis sessionStorage si pas dans l'URL
        const stored = sessionStorage.getItem('selectedEventId');
        return stored ? Number(stored) : null;
    }, [searchParams.get("eventId")]);

    // État depuis URL
    const isPlacementMode = searchParams.get("mode") === "placement";
    const isEquipmentPlacementMode = searchParams.get("mode") === "equipmentPlacement";
    const searchTerm = searchParams.get("search") || "";
    const searchTrigger = searchParams.get("searchTrigger");

    // Restaurer l'événement sélectionné dans l'URL si absent
    useEffect(() => {
        if (!searchParams.get("eventId") && selectedEventId) {
            const params = new URLSearchParams(searchParams);
            params.set("eventId", selectedEventId.toString());
            setSearchParams(params, { replace: true });
        }
    }, []);

    // Gérer l'affichage de l'indicateur de succès après ajout
    useEffect(() => {
        if (searchParams.get("poiCreated") === "true") {
            setShowSuccessIndicator(true);
            
            // Nettoyer le flag et masquer l'indicateur après 3 secondes
            const params = new URLSearchParams(searchParams);
            params.delete("poiCreated");
            setSearchParams(params, { replace: true });
            
            setTimeout(() => {
                setShowSuccessIndicator(false);
            }, 3000);
        }
    }, [searchParams.get("poiCreated")]);

    // Gérer la touche Échap pour annuler le mode placement
    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                const params = new URLSearchParams(searchParams);
                
                if (isPlacementMode) {
                    // Annuler le mode placement de POI
                    params.delete("mode");
                    setSearchParams(params);
                } else if (isEquipmentPlacementMode) {
                    // Annuler le mode placement d'équipement et revenir à la modal
                    params.delete("mode");
                    setSearchParams(params);
                }
            }
        };

        window.addEventListener("keydown", handleEscape);
        return () => window.removeEventListener("keydown", handleEscape);
    }, [isPlacementMode, isEquipmentPlacementMode, searchParams, setSearchParams]);

    // Calculer les résultats de recherche de manière dérivée (pas de useState)
    const searchResults = useMemo(() => {
        if (!searchTrigger || !searchTerm || !osmFeatures) {
            return [];
        }
        return formatSearchResults(searchOSMFeatures(searchTerm, osmFeatures));
    }, [searchTrigger, searchTerm, osmFeatures]);

    // Recentrage supprimé : la carte reste à sa position actuelle

    // Types frontend
    const frontendTypes = equipmentTypes.map((t: EquipmentType) => ({
        value: t.name.toLowerCase().replace(/\s+/g, '_').replace(/['éèê]/g, 'e'),
        label: t.name,
        backendId: t.id,
        backendName: t.name
    }));

    // Gérer le changement d'événement
    const handleEventChange = (eventId: number | null) => {
        const params = new URLSearchParams(searchParams);
        if (eventId) {
            params.set("eventId", eventId.toString());
        } else {
            params.delete("eventId");
        }
        setSearchParams(params);
    };

    // Filtrer les POI par événement sélectionné (avec useMemo pour optimisation)
    const selectedEvent = selectedEventId ? events.find((e: any) => e.id === selectedEventId) : null;
    
    const filteredPois = useMemo(() => {
        if (!selectedEventId) return pois;
        return pois.filter((poi: any) => {
            // Filtrer les POI qui appartiennent à cet événement via leur geometryId
            return poi.geometry?.event?.id === selectedEventId;
        });
    }, [selectedEventId, pois]);

    // Filtrer les équipements par POIs ET par types sélectionnés
    const filteredEquipments = useMemo(() => {
        const filteredPoiIds = new Set(filteredPois.map((poi: POI) => poi.id));
        return equipments.filter((eq: BackendEquipment) => 
            filteredPoiIds.has(eq.poiId) && selectedTypeIds.includes(eq.typeId)
        );
    }, [filteredPois, equipments, selectedTypeIds]);

    // Extraire les géométries de l'événement sélectionné uniquement
    const allProjectGeometries = useMemo(() => {
        if (!selectedEventId) return [];
        
        // Debug: vérifier les données
        console.log('🔍 selectedEvent:', selectedEvent);
        console.log('🔍 selectedEvent?.geometries:', selectedEvent?.geometries);
        
        return (selectedEvent?.geometries || []).map((geom: any) => ({
            coordinates: geom.coordinates,
            name: geom.name,
            color: geom.color,
            eventId: selectedEventId
        }));
    }, [selectedEventId, selectedEvent]);

    return (
        <div style={{
            height: "100vh",
            width: "100%",
            position: "relative",
            backgroundColor: "#58A84C",
            overflow: "hidden"
        }}>
            <EventHeader isMenuExpanded={isMenuExpanded} />
            <SideMenu onExpandedChange={setIsMenuExpanded} />
            {!isMenuExpanded && (
                <>
                    <SearchBar isMenuExpanded={isMenuExpanded} />
                    {!isPlacementMode && !showSuccessIndicator && <PlacementModeButton />}
                    
                    {/* Bouton filtre équipements */}
                    <button
                        onClick={() => setShowTypeFilter(!showTypeFilter)}
                        style={{
                            position: 'absolute',
                            top: '20px',
                            right: '20px',
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            border: 'none',
                            backgroundColor: showTypeFilter ? 'white' : '#8A33A6',
                            color: showTypeFilter ? '#8A33A6' : 'white',
                            cursor: 'pointer',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 1000,
                            transition: 'all 0.2s'
                        }}
                        title="Filtrer les équipements par type"
                    >
                        <Filter size={24} />
                    </button>

                    {/* Panneau de filtre */}
                    {showTypeFilter && (
                        <EquipmentTypeFilter
                            equipmentTypes={equipmentTypes}
                            selectedTypeIds={selectedTypeIds}
                            onSelectionChange={setSelectedTypeIds}
                        />
                    )}
                </>
            )}

            {isPlacementMode && (
                <PlacementIndicator isWaitingForCoordinates={false} />
            )}

            {showSuccessIndicator && (
                <PlacementIndicator 
                    isWaitingForCoordinates={false} 
                    message="Point d'intérêt ajouté avec succès !"
                    type="success"
                />
            )}

            <MapClient
                pois={filteredPois}
                equipments={filteredEquipments}
                frontendTypes={frontendTypes}
                osmFeatures={osmFeatures}
                searchResults={searchResults}
                onMapReady={setMap}
                onOsmFeaturesLoad={setOsmFeatures}
                eventPerimeters={allProjectGeometries}
                selectedEventId={selectedEventId}
                searchParams={searchParams}
            />

            <ConfirmationPopup />
            {!isMenuExpanded && <ExportModal mapInstance={map} />}

            {!isMenuExpanded && <MapControls mapInstance={map} />}

            {/* Routes enfants pour les modals - passer osmFeatures via context */}
            <Outlet context={{ osmFeatures, equipmentTypes, pois, equipments, events }} />
        </div>
    );
}
