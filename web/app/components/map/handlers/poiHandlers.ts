import type { POI } from "../types";
import { API_BASE_URL } from "../constants";

interface POIHandlersParams {
    leafletRef: React.MutableRefObject<any>;
    poiMarkersRef: React.MutableRefObject<any[]>;
    currentPOIMarkerRef: React.MutableRefObject<any>;
    setCurrentPOI: (poi: POI | null) => void;
    setEquipmentModal: (modal: any) => void;
}

export function createPOIHandlers({
    leafletRef,
    poiMarkersRef,
    currentPOIMarkerRef,
    setCurrentPOI,
    setEquipmentModal
}: POIHandlersParams) {
    const loadAllPOIs = async (map: any) => {
        try {
            const L = leafletRef.current;
            const response = await fetch(`${API_BASE_URL}/points`);
            if (!response.ok) return;

            const pois = await response.json();

            // Supprimer les anciens marqueurs POI
            poiMarkersRef.current.forEach(marker => marker.remove());
            poiMarkersRef.current = [];

            // Créer un marqueur pour chaque POI
            pois.forEach((poi: any) => {
                const poiMarker = L.marker([poi.lat, poi.lon], {
                    icon: L.divIcon({
                        className: 'poi-marker-permanent',
                        html: `<div style="
                            background: #D8B51E;
                            border-radius: 50%;
                            width: 24px;
                            height: 24px;
                            border: 3px solid white;
                            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                            cursor: pointer;
                        "></div>`,
                        iconSize: [24, 24],
                        iconAnchor: [12, 12]
                    })
                }).addTo(map).bindTooltip(`${poi.name} (${poi.equipments?.length || 0} équip.)`, { permanent: false, direction: 'top', className: 'poi-tooltip' });

                // Rendre le POI cliquable pour ajouter des équipements
                poiMarker.on('click', (e: any) => {
                    L.DomEvent.stopPropagation(e);

                    const poiData: POI = {
                        id: poi.id,
                        name: poi.name,
                        address: poi.address,
                        lat: poi.lat,
                        lon: poi.lon
                    };
                    setCurrentPOI(poiData);
                    currentPOIMarkerRef.current = poiMarker;

                    // Calculer la position du POI à l'écran
                    const point = map.latLngToContainerPoint([poi.lat, poi.lon]);

                    setEquipmentModal({
                        isOpen: true,
                        coordinates: null,
                        type: "",
                        quantity: 1,
                        isWaitingForCoordinates: false,
                        poiScreenPosition: point ? { x: point.x, y: point.y } : undefined
                    });
                });

                poiMarkersRef.current.push(poiMarker);
            });
        } catch (error) {
            console.error('Erreur lors du chargement des POIs:', error);
        }
    };

    return { loadAllPOIs };
}
