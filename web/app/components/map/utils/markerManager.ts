import type { POI, BackendEquipment, FrontendEquipmentType } from "../types";

export interface AddPOIMarkersOptions {
  map: any;
  pois: POI[];
  equipments: BackendEquipment[];
  searchParams: URLSearchParams;
  navigate: (path: string) => void;
}

export interface AddEquipmentMarkersOptions {
  map: any;
  equipments: BackendEquipment[];
  frontendTypes: FrontendEquipmentType[];
  pois: POI[];
}

/**
 * Ajoute les markers POI à la carte
 */
export async function addPOIMarkers({
  map,
  pois,
  equipments,
  searchParams,
  navigate,
}: AddPOIMarkersOptions): Promise<void> {
  const L = await import("leaflet");

  pois.forEach((poi: POI) => {
    // Compter les équipements associés à ce POI
    const equipmentCount = equipments.filter(
      (eq: BackendEquipment) => eq.poiId === poi.id,
    ).length;

    const marker = L.marker([poi.lat, poi.lon], {
      icon: L.divIcon({
        className: "poi-marker",
        html: `<div data-poi-id="${poi.id}" style="background: #D8B51E; width: 24px; height: 24px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); position: relative; z-index: 10;"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      }),
    }).addTo(map);

    // Tooltip au survol avec nom et nombre d'équipements
    marker.bindTooltip(`${poi.name} (${equipmentCount})`, {
      permanent: false,
      direction: "top",
      offset: [0, -12],
      className: "poi-tooltip",
    });

    marker.bindPopup(`<strong>${poi.name}</strong><br>${poi.address || ""}`);

    // Gérer les clics sur POI
    marker.on("click", (_e: any) => {
      // En mode equipmentPlacement, empêcher l'ouverture du modal POI
      const mode = searchParams.get("mode");
      if (mode === "equipmentPlacement") {
        return;
      }

      // Naviguer vers la route d'équipement du POI
      const params = new URLSearchParams(searchParams);
      navigate(`/map/poi/${poi.id}/equipment?${params.toString()}`);
    });
  });
}

/**
 * Ajoute les markers d'équipement à la carte
 * Retourne les markers pour la gestion de visibilité
 */
export async function addEquipmentMarkers({
  map,
  equipments,
  frontendTypes,
  pois,
}: AddEquipmentMarkersOptions): Promise<any[]> {
  const L = await import("leaflet");
  const equipmentMarkers: any[] = [];

  equipments.forEach((eq: BackendEquipment) => {
    const type = frontendTypes.find(
      (t: FrontendEquipmentType) => t.backendId === eq.typeId,
    );
    const typeLabel = type?.label || "Équipement";

    // Trouver le POI associé
    const associatedPoi = pois.find((p: POI) => p.id === eq.poiId);
    const poiName = associatedPoi?.name || "POI inconnu";

    const marker = L.marker([eq.lat, eq.lon], {
      icon: L.divIcon({
        className: "equipment-marker",
        html: `<div style="background: #8A33A6; color: white; padding: 4px 8px; border-radius: 4px; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); font-weight: bold; font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px; display: flex; align-items: center; justify-content: center;">${typeLabel}: ${eq.elements}${eq.elementLength ? ` (${eq.elementLength}m)` : ""}</div>`,
        iconSize: [150, 24],
        iconAnchor: [75, 12],
      }),
    })
      .addTo(map)
      .bindPopup(
        `<strong>${typeLabel}</strong><br>Éléments : ${eq.elements}${eq.elementLength ? `<br>Longueur/élément : ${eq.elementLength}m` : ""}<br>Pour : ${poiName}`,
      );

    equipmentMarkers.push(marker);
  });

  return equipmentMarkers;
}

/**
 * Configure la visibilité des équipements selon le zoom
 */
export function setupEquipmentVisibility(map: any, markers: any[]): () => void {
  const updateEquipmentVisibility = () => {
    const zoom = map.getZoom();
    markers.forEach((marker) => {
      if (zoom < 16) {
        marker.remove();
      } else if (!map.hasLayer(marker)) {
        marker.addTo(map);
      }
    });
  };

  map.on("zoomend", updateEquipmentVisibility);
  updateEquipmentVisibility();

  // Retourner une fonction de nettoyage
  return () => {
    map.off("zoomend", updateEquipmentVisibility);
  };
}

/**
 * Supprime tous les markers de la carte
 */
export async function clearMarkers(map: any): Promise<void> {
  const L = await import("leaflet");

  map.eachLayer((layer: any) => {
    if (layer instanceof L.Marker) {
      map.removeLayer(layer);
    }
  });
}
