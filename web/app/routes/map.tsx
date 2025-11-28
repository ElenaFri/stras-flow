import { useState, useEffect } from "react";
import { useLoaderData, useSearchParams, useNavigate, redirect } from "react-router";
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

export function meta() {
    return [
        { title: "Stras' Flow" },
        { name: "description", content: "Planification d'événements à Strasbourg" },
    ];
}

// Loader
export async function clientLoader() {
    // Vérifier l'authentification
    if (sessionStorage.getItem('authenticated') !== 'true') {
        throw redirect("/");
    }

    const [typesRes, poisRes, equipmentsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/types`),
        fetch(`${API_BASE_URL}/points`),
        fetch(`${API_BASE_URL}/equipments`)
    ]);

    return {
        equipmentTypes: typesRes.ok ? await typesRes.json() : [],
        pois: poisRes.ok ? await poisRes.json() : [],
        equipments: equipmentsRes.ok ? await equipmentsRes.json() : []
    };
}

// Action
export async function action({ request }: ActionFunctionArgs) {
    const formData = await request.formData();
    const intent = formData.get("intent");
    const url = new URL(request.url);

    if (intent === "search") {
        const searchTerm = formData.get("search") as string;
        url.searchParams.set("search", searchTerm);
        url.searchParams.delete("searchResults"); // Supprimer les anciens résultats
        return redirect(url.pathname + url.search);
    }

    if (intent === "create-poi") {
        const response = await fetch(`${API_BASE_URL}/points`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: formData.get("name"),
                lat: parseFloat(formData.get("lat") as string),
                lon: parseFloat(formData.get("lon") as string),
                address: formData.get("address") || "",
                comment: formData.get("comment") || ""
            })
        });
        const newPOI = await response.json();

        const params = new URLSearchParams(url.searchParams);
        params.set("modal", "equipment");
        params.set("poiId", newPOI.id.toString());
        params.delete("poiModal");
        params.delete("poiLat");
        params.delete("poiLon");
        params.delete("poiName");
        params.delete("poiAddress");
        params.delete("poiComment");

        return redirect(`/map?${params}`);
    }

    if (intent === "create-equipment") {
        await fetch(`${API_BASE_URL}/equipments`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                typeId: parseInt(formData.get("typeId") as string),
                poiId: parseInt(formData.get("poiId") as string),
                quantity: parseInt(formData.get("quantity") as string),
                lat: parseFloat(formData.get("lat") as string),
                lon: parseFloat(formData.get("lon") as string)
            })
        });

        const params = new URLSearchParams(url.searchParams);
        params.set("modal", "confirm");
        params.delete("poiId");
        params.delete("eqType");
        params.delete("eqQty");

        return redirect(`/map?${params}`);
    }

    if (intent === "delete-poi") {
        const poiId = formData.get("poiId");
        await fetch(`${API_BASE_URL}/points/${poiId}`, {
            method: "DELETE"
        });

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
    const { equipmentTypes, pois, equipments } = useLoaderData<typeof clientLoader>();
    const [searchParams] = useSearchParams();

    // État Leaflet (nécessaire pour DOM)
    const [map, setMap] = useState<any>(null);
    const [osmFeatures, setOsmFeatures] = useState<any>(null);

    // État depuis URL
    const isPlacementMode = searchParams.get("mode") === "placement";
    const searchTerm = searchParams.get("search") || "";

    // Calculer les résultats de recherche (dérivé de l'état)
    const searchResults = searchTerm && osmFeatures ? (() => {
        const results = osmFeatures.features.filter((f: any) => {
            const name = f.properties?.name?.toLowerCase() || '';
            const addr = f.properties?.['addr:street']?.toLowerCase() || '';
            const housenumber = f.properties?.['addr:housenumber'] || '';
            const fullAddress = `${housenumber} ${addr}`.toLowerCase();
            const search = searchTerm.toLowerCase();
            
            return name.includes(search) || fullAddress.includes(search) || addr.includes(search);
        });

        return results.map((r: any) => ({
            lat: Array.isArray(r.geometry.coordinates[0]) ? r.geometry.coordinates[0][1] : r.geometry.coordinates[1],
            lon: Array.isArray(r.geometry.coordinates[0]) ? r.geometry.coordinates[0][0] : r.geometry.coordinates[0],
            name: r.properties?.name || r.properties?.['addr:street'] || 'Résultat'
        }));
    })() : [];

    // Types frontend
    const frontendTypes = equipmentTypes.map((t: EquipmentType) => ({
        value: t.name.toLowerCase().replace(/\s+/g, '_').replace(/['éèê]/g, 'e'),
        label: t.name,
        backendId: t.id,
        backendName: t.name
    }));

    // useEffect pour centrer la carte sur le premier résultat de recherche
    useEffect(() => {
        if (searchResults.length > 0 && map) {
            const firstResult = searchResults[0];
            map.setView([firstResult.lat, firstResult.lon], 17);
        }
    }, [searchResults, map]);

    return (
        <div style={{
            height: "100vh",
            width: "100%",
            position: "relative",
            backgroundColor: "#58A84C",
            overflow: "hidden"
        }}>
            <SearchBar />
            <PlacementModeButton />

            {isPlacementMode && (
                <PlacementIndicator isWaitingForCoordinates={false} />
            )}

            <MapClient
                pois={pois}
                equipments={equipments}
                frontendTypes={frontendTypes}
                osmFeatures={osmFeatures}
                searchResults={JSON.stringify(searchResults)}
                onMapReady={setMap}
                onOsmFeaturesLoad={setOsmFeatures}
            />

            <POIModal osmFeatures={osmFeatures} />
            <EquipmentModal />
            <ConfirmationPopup />
            <ExportModal />

            <MapControls mapInstance={map} />
        </div>
    );
}
