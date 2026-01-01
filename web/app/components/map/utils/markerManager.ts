import type { POI, BackendEquipment, FrontendEquipmentType } from "../types";
import { generateHorizontalPolyline } from "./geometryRotation";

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
  onEquipmentSelect?: (equipment: BackendEquipment) => void;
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
}: AddPOIMarkersOptions): Promise<any[]> {
  const L = await import("leaflet");
  const poiMarkers: any[] = [];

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
    
    poiMarkers.push(marker);
  });
  
  return poiMarkers;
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
  onEquipmentSelect,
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

    // Si l'équipement a une géométrie polyligne explicite
    if (eq.geometry?.type === "LineString" && eq.geometry.coordinates.length >= 2) {
      // Convertir les coordonnées [lon, lat] en [lat, lon] pour Leaflet
      const latLngs = eq.geometry.coordinates.map(([lon, lat]) => [lat, lon] as [number, number]);
      
      // Créer la polyligne violette épaisse
      const polyline = L.polyline(latLngs, {
        color: "#8A33A6",
        weight: 4,
        opacity: 1,
        fillOpacity: 0,
        fill: false,
        interactive: true,
        bubblingMouseEvents: false,
      } as any)
        .addTo(map)
        .bindTooltip(
          `<strong>${typeLabel}</strong><br>Éléments : ${eq.elements}${eq.elementLength ? `<br>Longueur/élément : ${eq.elementLength}m` : ""}<br>Pour : ${poiName}<br><em style="color: #8A33A6;">Cliquez pour pivoter</em>`,
          { sticky: true, permanent: false }
        );

      // Ajouter un gestionnaire de clic pour sélectionner l'équipement
      if (onEquipmentSelect) {
        polyline.on("click", (e: any) => {
          L.DomEvent.stopPropagation(e);
          onEquipmentSelect(eq);
        });
        // Changer le curseur au survol
        polyline.on("mouseover", () => {
          (polyline as any)._path.style.cursor = "pointer";
        });
      }

      equipmentMarkers.push(polyline);

      // Ajouter des marqueurs carrés violets aux extrémités
      const startMarker = L.marker(latLngs[0], {
        icon: L.divIcon({
          className: "polyline-endpoint",
          html: `<div style="background: #8A33A6; width: 12px; height: 12px; border: 2px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.4);"></div>`,
          iconSize: [12, 12],
          iconAnchor: [6, 6],
        }),
      }).addTo(map);
      equipmentMarkers.push(startMarker);

      const endMarker = L.marker(latLngs[latLngs.length - 1], {
        icon: L.divIcon({
          className: "polyline-endpoint",
          html: `<div style="background: #8A33A6; width: 12px; height: 12px; border: 2px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.4);"></div>`,
          iconSize: [12, 12],
          iconAnchor: [6, 6],
        }),
      }).addTo(map);
      equipmentMarkers.push(endMarker);
    } 
    // Si on a une elementLength définie, générer automatiquement une polyligne (même pour 1 élément)
    else if (eq.elementLength) {
      // Calculer la longueur totale en mètres
      const totalLengthMeters = eq.elements * eq.elementLength;
      
      // Générer une polyligne horizontale avec des distances géographiques réelles
      const coords = generateHorizontalPolyline(
        [eq.lon, eq.lat],
        totalLengthMeters,
        eq.elements
      );
      
      // Convertir en [lat, lon] pour Leaflet
      const latLngs = coords.map(([lon, lat]) => [lat, lon] as [number, number]);
      
      // Créer la polyligne violette épaisse
      const polyline = L.polyline(latLngs, {
        color: "#8A33A6",
        weight: 4,
        opacity: 1,
        fillOpacity: 0,
        fill: false,
        interactive: true,
        bubblingMouseEvents: false,
      } as any)
        .addTo(map)
        .bindTooltip(
          `<strong>${typeLabel}</strong><br>Éléments : ${eq.elements}<br>Longueur/élément : ${eq.elementLength}m<br>Total : ${totalLengthMeters}m<br>Pour : ${poiName}<br><em style="color: #8A33A6;">Cliquez pour pivoter</em>`,
          { sticky: true, permanent: false }
        );

      // Ajouter un gestionnaire de clic pour sélectionner l'équipement
      if (onEquipmentSelect) {
        polyline.on("click", (e: any) => {
          L.DomEvent.stopPropagation(e);
          onEquipmentSelect(eq);
        });
        // Changer le curseur au survol
        polyline.on("mouseover", () => {
          (polyline as any)._path.style.cursor = "pointer";
        });
      }

      equipmentMarkers.push(polyline);

      // Ajouter des marqueurs carrés violets aux extrémités
      const startMarker = L.marker(latLngs[0], {
        icon: L.divIcon({
          className: "polyline-endpoint",
          html: `<div style="background: #8A33A6; width: 12px; height: 12px; border: 2px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.4);"></div>`,
          iconSize: [12, 12],
          iconAnchor: [6, 6],
        }),
      }).addTo(map);
      equipmentMarkers.push(startMarker);

      const endMarker = L.marker(latLngs[latLngs.length - 1], {
        icon: L.divIcon({
          className: "polyline-endpoint",
          html: `<div style="background: #8A33A6; width: 12px; height: 12px; border: 2px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.4);"></div>`,
          iconSize: [12, 12],
          iconAnchor: [6, 6],
        }),
      }).addTo(map);
      equipmentMarkers.push(endMarker);
    } 
    else {
      // Sinon, afficher un simple carré violet
      const marker = L.marker([eq.lat, eq.lon], {
        icon: L.divIcon({
          className: "equipment-marker",
          html: `<div style="background: #8A33A6; width: 16px; height: 16px; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        }),
      })
        .addTo(map)
        .bindTooltip(
          `<strong>${typeLabel}</strong><br>Éléments : ${eq.elements}<br>Pour : ${poiName}`,
          { sticky: true, permanent: false, direction: "top" }
        );

      equipmentMarkers.push(marker);
    }
  });

  return equipmentMarkers;
}

/**
 * Configure la visibilité des équipements selon le zoom
 */
export function setupEquipmentVisibility(map: any, markers: any[], poiMarkers?: any[]): () => void {
  const updateEquipmentVisibility = () => {
    const zoom = map.getZoom();
    markers.forEach((marker) => {
      if (zoom < 16) {
        marker.remove();
      } else if (!map.hasLayer(marker)) {
        marker.addTo(map);
      }
    });
    
    // Ajuster les POI selon le zoom
    if (poiMarkers) {
      poiMarkers.forEach((poi) => {
        if (poi._icon) {
          // Semi-transparent quand les équipements sont visibles
          poi._icon.style.opacity = zoom >= 16 ? "0.5" : "1";
          
          // Ajuster la taille aux zooms 14 et 15
          const size = (zoom === 14 || zoom === 15) ? 16 : 24;
          const anchor = size / 2;
          
          // Récupérer l'ID du POI depuis le data attribute
          const poiDiv = poi._icon.querySelector('div[data-poi-id]');
          const poiId = poiDiv ? poiDiv.getAttribute('data-poi-id') : '';
          
          // Recréer l'icône avec la nouvelle taille
          const newIcon = (window as any).L.divIcon({
            className: "poi-marker",
            html: `<div data-poi-id="${poiId}" style="background: #D8B51E; width: ${size}px; height: ${size}px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); position: relative; z-index: 10;"></div>`,
            iconSize: [size, size],
            iconAnchor: [anchor, anchor],
          });
          
          poi.setIcon(newIcon);
        }
      });
    }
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
