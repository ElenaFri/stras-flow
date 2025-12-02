import { useState, useEffect, useMemo } from "react";
import { useLoaderData, useSearchParams, useNavigate, redirect, Outlet } from "react-router";
import type { ActionFunctionArgs } from "react-router";
import type { EquipmentType, POI, BackendEquipment } from "~/components/map/types";
import { API_BASE_URL } from "~/components/map/constants";
import { SearchBar } from "~/components/map/SearchBar";
import { POIModal } from "~/components/map/POIModal";
import { EquipmentModal } from "~/components/map/EquipmentModal";
import { ConfirmationPopup } from "~/components/map/ConfirmationPopup";
import { searchOSMFeatures, formatSearchResults, extractCoordinates } from "~/components/map/utils/searchHelpers";
import { PlacementModeButton } from "~/components/map/PlacementModeButton";
import { PlacementIndicator } from "~/components/map/PlacementIndicator";
import { MapClient } from "~/components/map/MapClient";
import { MapControls } from "~/components/map/MapControls";
import { ExportModal } from "~/components/export/ExportModal";
import { EventSelector } from "~/components/map/EventSelector";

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
        projects: projectsRes.ok ? await projectsRes.json() : []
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

        return redirect("/map");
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
            const closingPoint = coords.pop(); // Enlever le dernier point (fermeture)
            
            // Ajouter le nouveau point
            coords.push([pointLng, pointLat]);
            
            // Remettre le point de fermeture (doit être identique au premier)
            coords.push(coords[0]);
            
            // Mettre à jour la géométrie avec les nouvelles coordonnées
            const updatedData = {
                ...geometry.data,
                coordinates: [coords]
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
        url.searchParams.set('mode', 'placement');
        url.searchParams.set('eventId', String(projectId));
        url.searchParams.set('lat', String(pointLat));
        url.searchParams.set('lon', String(pointLng));
        url.searchParams.set('createPoi', 'true');
        return redirect(url.pathname + url.search);
    }

    if (intent === "create-poi") {
        const eventId = formData.get("eventId") || url.searchParams.get("eventId");
        
        // Validation: eventId doit exister et être valide
        if (!eventId || isNaN(Number(eventId))) {
            throw new Error("ID d'événement invalide");
        }
        
        const enventfetch = await fetch(`${API_BASE_URL}/projects/${eventId}`);
        const event = enventfetch.ok ? await enventfetch.json() : [];
        if (!event) {
            throw new Error("Événement non trouvé");
        }
        const geom = event?.geometries?.[0].id;
        
        // Validation: coordonnées
        const lat = parseFloat(formData.get("lat") as string);
        const lon = parseFloat(formData.get("lon") as string);
        const name = (formData.get("name") as string || "").trim();
        
        if (!name || name.length < 1) {
            throw new Error("Le nom du POI est requis");
        }
        
        if (isNaN(lat) || lat < -90 || lat > 90) {
            throw new Error("Latitude invalide (doit être entre -90 et 90)");
        }
        
        if (isNaN(lon) || lon < -180 || lon > 180) {
            throw new Error("Longitude invalide (doit être entre -180 et 180)");
        }
        
        const response = await fetch(`${API_BASE_URL}/points`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: name,
                lat: lat,
                lon: lon,
                address: formData.get("address") || "",
                comment: formData.get("comment") || "",
                geometryId: geom
            })
        });
        
        if (!response.ok) {
            throw new Error("Erreur lors de la création du POI");
        }
        
        const newPOI = await response.json();

        // Simplement fermer le modal POI et retourner à la carte
        const params = new URLSearchParams(url.searchParams);
        params.delete("poiModal");
        params.delete("poiLat");
        params.delete("poiLon");
        params.delete("poiName");
        params.delete("poiAddress");
        params.delete("poiComment");

        return redirect(`/map?${params}`);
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

    if (intent === "delete-poi") {
        const poiId = formData.get("poiId");
        
        // Validation: poiId doit être un nombre valide
        if (!poiId || isNaN(Number(poiId))) {
            throw new Error("ID de POI invalide");
        }
        
        const response = await fetch(`${API_BASE_URL}/points/${poiId}`, {
            method: "DELETE"
        });
        
        if (!response.ok && response.status !== 404) {
            throw new Error("Erreur lors de la suppression du POI");
        }

        const params = new URLSearchParams(url.searchParams);
        params.delete("modal");
        params.delete("poiId");
        params.delete("eqType");
        params.delete("eqQty");

        return redirect(`/map?${params}`);
    }

    if (intent === "map-click") {
        const lat = parseFloat(formData.get("lat") as string);
        const lon = parseFloat(formData.get("lon") as string);

        const params = new URLSearchParams(url.searchParams);
        params.set("poiModal", "true");
        params.set("poiLat", lat.toString());
        params.set("poiLon", lon.toString());
        params.set("poiAddress", "");
        params.set("poiName", "");
        params.set("poiComment", "");

        return redirect(`/map?${params}`);
    }

    if (intent === "poi-click") {
        const poiId = formData.get("poiId");
        const params = new URLSearchParams(url.searchParams);
        params.set("modal", "equipment");
        params.set("poiId", poiId as string);
        if (!params.has("eqType")) {
            params.set("eqType", "banc");
        }
        if (!params.has("eqQty")) {
            params.set("eqQty", "1");
        }

        return redirect(`/map?${params}`);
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

    // Filtrer les POI par événement sélectionné
    const selectedEvent = selectedEventId ? projects.find((p: any) => p.id === selectedEventId) : null;
    const filteredPois = selectedEventId
        ? pois.filter((poi: POI) => {
            // Filtrer les POI qui appartiennent aux géométries de ce projet
            return selectedEvent?.geometries?.some((geom: any) =>
                geom.points?.some((p: any) => p.id === poi.id)
            );
        })
        : pois;

    // Extraire les géométries du projet sélectionné uniquement
    const allProjectGeometries = selectedEventId
        ? (selectedEvent?.geometries || []).map((geom: any) => ({
            data: geom.data,
            projectId: selectedEventId
        }))
        : [];

    return (
        <div style={{
            height: "100vh",
            width: "100%",
            position: "relative",
            backgroundColor: "#58A84C",
            overflow: "hidden"
        }}>
            <EventSelector
                events={projects}
                selectedEventId={selectedEventId}
                onEventChange={handleEventChange}
            />
            <SearchBar />
            <PlacementModeButton />

            {isPlacementMode && (
                <PlacementIndicator isWaitingForCoordinates={false} />
            )}

            <MapClient
                pois={filteredPois}
                equipments={equipments}
                frontendTypes={frontendTypes}
                osmFeatures={osmFeatures}
                searchResults={searchResults}
                onMapReady={setMap}
                onOsmFeaturesLoad={setOsmFeatures}
                eventPerimeters={allProjectGeometries}
                selectedEventId={selectedEventId}
            />

            <POIModal osmFeatures={osmFeatures} />
            <EquipmentModal />
            <ConfirmationPopup />
            <ExportModal mapInstance={map} />

            <MapControls mapInstance={map} />

            {/* Route enfant pour la modal d'ajout d'événement */}
            <Outlet />
        </div>
    );
}
