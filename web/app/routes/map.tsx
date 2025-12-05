import { useState, useEffect, useMemo } from "react";
import { useLoaderData, useSearchParams, useNavigate, redirect, Outlet } from "react-router";
import type { ActionFunctionArgs } from "react-router";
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
import { EventSelector } from "~/components/map/EventSelector";
import { DeadlinesPanel } from "~/components/map/DeadlinesPanel";
import { SideMenu } from "~/components/map/SideMenu";

export function meta() {
    return [
        { title: "Stras' Flow" },
        { name: "description", content: "Planification d'événements à Strasbourg" },
    ];
}

// Loader
export async function loader() {
    const [typesRes, poisRes, equipmentsRes, projectsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/types`),
        fetch(`${API_BASE_URL}/points`),
        fetch(`${API_BASE_URL}/equipments`),
        fetch(`${API_BASE_URL}/projects`)
    ]);

    return {
        equipmentTypes: typesRes.ok ? await typesRes.json() : [],
        pois: poisRes.ok ? await poisRes.json() : [],
        equipments: equipmentsRes.ok ? await equipmentsRes.json() : [],
        projects: projectsRes.ok ? await projectsRes.json() : [],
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
export async function action({ request }: ActionFunctionArgs) {
    const formData = await request.formData();
    const intent = formData.get("intent");
    const url = new URL(request.url);

    if (intent === "search") {
        const searchTerm = formData.get("search") as string;
        url.searchParams.set("search", searchTerm);
        url.searchParams.set("searchTrigger", Date.now().toString());
        return redirect(url.pathname + url.search);
    }

    if (intent === "edit-project") {
        const projectId = formData.get("projectId");
        return redirect(`/map/events/${projectId}/edit`);
    }

    if (intent === "delete-project") {
        const projectId = formData.get("projectId");
        if (!projectId) {
            throw new Error("ID de projet manquant");
        }

        const response = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error("Erreur lors de la suppression du projet");
        }

        // Rediriger vers /map en nettoyant l'eventId si nécessaire
        // React Router revalidera automatiquement le loader
        const currentEventId = url.searchParams.get("eventId");
        if (currentEventId === projectId) {
            // Le projet supprimé était sélectionné, on désélectionne
            return redirect("/map");
        }
        // Sinon, garder les autres paramètres
        return redirect(url.pathname + url.search);
    }

    if (intent === "expand-geometry") {
        const projectId = formData.get("projectId");
        const pointLng = parseFloat(formData.get("pointLng") as string);
        const pointLat = parseFloat(formData.get("pointLat") as string);

        if (!projectId || isNaN(pointLng) || isNaN(pointLat)) {
            throw new Error("Données invalides pour l'extension de géométrie");
        }

        // Récupérer le projet et ses géométries
        const projectResponse = await fetch(`${API_BASE_URL}/projects/${projectId}`);
        if (!projectResponse.ok) {
            throw new Error("Projet non trouvé");
        }
        const project = await projectResponse.json();

        if (!project.geometries || project.geometries.length === 0) {
            throw new Error("Le projet n'a pas de géométrie à étendre");
        }

        // Étendre la première géométrie en ajoutant le point
        const geometry = project.geometries[0];
        if (geometry.data.type === 'Polygon' && geometry.data.coordinates[0]) {
            // Créer une copie des coordonnées et enlever le point de fermeture
            const coords = [...geometry.data.coordinates[0]];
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
                ...geometry.data,
                coordinates: [sortedCoords]
            };
            
            const updateResponse = await fetch(`${API_BASE_URL}/geometries/${geometry.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    data: updatedData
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
        params.set('eventId', String(projectId));
        params.set('lat', String(pointLat));
        params.set('lon', String(pointLng));
        return redirect(`/map/poi/new?${params}`);
    }

    if (intent === "create-equipment") {
        // Validation: quantité doit être >= 1
        const quantity = parseInt(formData.get("quantity") as string);
        const typeId = parseInt(formData.get("typeId") as string);
        const poiId = parseInt(formData.get("poiId") as string);
        const lat = parseFloat(formData.get("lat") as string);
        const lon = parseFloat(formData.get("lon") as string);
        
        if (isNaN(quantity) || quantity < 1) {
            throw new Error("La quantité doit être au moins 1");
        }
        
        if (quantity > 10000) {
            throw new Error("La quantité ne peut pas dépasser 10000");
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

        await fetch(`${API_BASE_URL}/equipments`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                typeId: typeId,
                poiId: poiId,
                quantity: quantity,
                lat: lat,
                lon: lon
            })
        });

        const params = new URLSearchParams(url.searchParams);
        params.set("modal", "confirm");
        params.delete("poiId");
        params.delete("eqType");
        params.delete("eqQty");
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

    if (intent === "poi-click") {
        const poiId = formData.get("poiId");
        const params = new URLSearchParams(url.searchParams);

        return redirect(`/map/poi/${poiId}/equipment?${params}`);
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
    const { equipmentTypes, pois, equipments, projects } = useLoaderData<typeof clientLoader>();
    const [searchParams, setSearchParams] = useSearchParams();

    // État Leaflet (nécessaire pour DOM)
    const [map, setMap] = useState<any>(null);
    const [osmFeatures, setOsmFeatures] = useState<any>(null);
    
    // État du menu déployé
    const [isMenuExpanded, setIsMenuExpanded] = useState(false);

    // État de l'événement sélectionné
    const selectedEventId = searchParams.get("eventId") ? Number(searchParams.get("eventId")) : null;

    // État depuis URL
    const isPlacementMode = searchParams.get("mode") === "placement";
    const searchTerm = searchParams.get("search") || "";
    const searchTrigger = searchParams.get("searchTrigger");

    // Calculer les résultats de recherche de manière dérivée (pas de useState)
    const searchResults = useMemo(() => {
        if (!searchTrigger || !searchTerm || !osmFeatures) {
            return [];
        }
        return formatSearchResults(searchOSMFeatures(searchTerm, osmFeatures));
    }, [searchTrigger, searchTerm, osmFeatures]);

    // Effet uniquement pour centrer la carte sur le premier résultat
    useEffect(() => {
        if (searchResults.length > 0 && map) {
            map.setView([searchResults[0].lat, searchResults[0].lon], 17);
        }
    }, [searchResults, map]);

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
    const selectedEvent = selectedEventId ? projects.find((p: any) => p.id === selectedEventId) : null;
    
    const filteredPois = useMemo(() => {
        if (!selectedEventId) return pois;
        return pois.filter((poi: any) => {
            // Filtrer les POI qui appartiennent à ce projet via leur geometryId
            return poi.geometry?.project?.id === selectedEventId;
        });
    }, [selectedEventId, pois]);

    // Filtrer les équipements pour ne garder que ceux associés aux POIs filtrés
    const filteredEquipments = useMemo(() => {
        const filteredPoiIds = new Set(filteredPois.map((poi: POI) => poi.id));
        return equipments.filter((eq: BackendEquipment) => 
            filteredPoiIds.has(eq.poiId)
        );
    }, [filteredPois, equipments]);

    // Extraire les géométries du projet sélectionné uniquement
    const allProjectGeometries = useMemo(() => {
        if (!selectedEventId) return [];
        return (selectedEvent?.geometries || []).map((geom: any) => ({
            data: geom.data,
            projectId: selectedEventId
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
            <SideMenu onExpandedChange={setIsMenuExpanded} />
            {!isMenuExpanded && (
                <>
                    <DeadlinesPanel projects={projects} />
                    <EventSelector
                        events={projects}
                        selectedEventId={selectedEventId}
                        onEventChange={handleEventChange}
                    />
                    <SearchBar />
                    <PlacementModeButton />
                </>
            )}

            {isPlacementMode && (
                <PlacementIndicator isWaitingForCoordinates={false} />
            )}

            <MapClient
                key={`map-${selectedEventId || 'all'}`}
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
            <Outlet context={{ osmFeatures, equipmentTypes, pois, equipments, projects }} />
        </div>
    );
}
