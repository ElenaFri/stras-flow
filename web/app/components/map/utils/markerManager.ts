import type { POI, BackendEquipment, FrontendEquipmentType } from "../types";
import type { AttentionPoint } from "~/types/calendar";
import { generateHorizontalPolyline } from "./geometryRotation";
import { makeEquipmentDraggable, type DragDropHandlers } from "./equipmentDragDrop";
import { makePolylineRotatable, removeRotationHandles } from "./polylineRotation";
import { calculatePolylineLength, formatLength } from "./equipmentPlacement";
import { makePolylineEditable } from "./polylineEditor";
import { API_BASE_URL } from "../constants";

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
  onEquipmentUpdate?: (equipmentId: number, data: { lat?: number; lon?: number; geometry?: any }) => void;
  onRotationEnd?: (equipmentId: number, geometry: any) => void;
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
    (marker as any)._isManaged = true;

    // Tooltip au survol avec nom et nombre d'équipements
    marker.bindTooltip(`${poi.name} (${equipmentCount})`, {
      permanent: false,
      direction: "top",
      offset: [0, -12],
      className: "poi-tooltip",
    });

    // Popup avec photo si disponible
    let popupContent = `<strong>${poi.name}</strong>`;
    if (poi.address) {
      popupContent += `<br>${poi.address}`;
    }
    
    // Afficher la première photo si elle existe
    if (poi.photos && Array.isArray(poi.photos) && poi.photos.length > 0) {
      const photoUrl = `http://${typeof window !== "undefined" ? window.location.hostname : "localhost"}:4000/photos/${poi.photos[0]}`;
      popupContent += `<br><img src="${photoUrl}" style="max-width: 200px; margin-top: 8px; border-radius: 4px;" alt="Photo du POI" />`;
    }
    
    marker.bindPopup(popupContent);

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
  onEquipmentUpdate,
  onRotationEnd,
}: AddEquipmentMarkersOptions): Promise<any[]> {
  const L = await import("leaflet");
  const equipmentMarkers: any[] = [];

  // Préparer les handlers pour le drag & drop
  const dragDropHandlers: DragDropHandlers | undefined = onEquipmentUpdate ? {
    onUpdate: onEquipmentUpdate,
  } : undefined;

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
      
      // Calculer la longueur totale : si elementLength défini, utiliser elements × elementLength
      const totalLength = eq.elementLength 
        ? eq.elements * eq.elementLength 
        : calculatePolylineLength(eq.geometry.coordinates);
      const lengthText = formatLength(totalLength);
      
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
          `<strong>${typeLabel}</strong><br>Longueur totale : ${lengthText}<br>Éléments : ${eq.elements}${eq.elementLength ? `<br>Longueur/élément : ${eq.elementLength}m` : ""}<br>Pour : ${poiName}`,
          { sticky: true, permanent: false }
        );
      (polyline as any)._isManaged = true;

      // Ajouter les gestionnaires de clic si onEquipmentSelect est fourni
      if (onEquipmentSelect) {
        polyline.on("click", (e: any) => {
          if (e.originalEvent) {
            e.originalEvent.stopPropagation?.();
          }
          onEquipmentSelect(eq);
        });
        
        polyline.on("mouseover", () => {
          if ((polyline as any)._path) {
            (polyline as any)._path.style.cursor = "pointer";
          }
        });
        
        polyline.on("mouseout", () => {
          if ((polyline as any)._path) {
            (polyline as any)._path.style.cursor = "";
          }
        });
      }

      // Ajouter des poignées de rotation interactives
      if (onRotationEnd) {
        makePolylineRotatable(polyline, eq, map, {
          onRotationEnd: (equipment, geometry) => {
            onRotationEnd(equipment.id, geometry);
          },
        }).then((handles) => {
          // Stocker les handles sur la polyligne pour pouvoir les masquer/afficher selon le zoom
          (polyline as any)._rotationHandles = handles;
        });
      }

      // Activer le drag & drop si le handler est fourni
      if (dragDropHandlers) {
        makeEquipmentDraggable(polyline, eq, map, dragDropHandlers);
      }

      // Activer l'édition des vertices pour les polylignes (y compris lignes droites)
      if (onEquipmentUpdate && eq.geometry.coordinates.length >= 2) {
        makePolylineEditable(polyline, eq, map, {
          onVertexDragEnd: (equipmentId, geometry) => {
            onEquipmentUpdate(equipmentId, { geometry });
          },
        }).then((markers) => {
          // Stocker les marqueurs de vertex sur la polyligne
          (polyline as any)._vertexMarkers = markers;
        });
      }

      equipmentMarkers.push(polyline);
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
          `<strong>${typeLabel}</strong><br>Éléments : ${eq.elements}<br>Longueur/élément : ${eq.elementLength}m<br>Total : ${totalLengthMeters}m<br>Pour : ${poiName}`,
          { sticky: true, permanent: false }
        );
      (polyline as any)._isManaged = true;

      // Ajouter les gestionnaires de clic si onEquipmentSelect est fourni
      if (onEquipmentSelect) {
        polyline.on("click", (e: any) => {
          if (e.originalEvent) {
            e.originalEvent.stopPropagation?.();
          }
          onEquipmentSelect(eq);
        });
        
        polyline.on("mouseover", () => {
          if ((polyline as any)._path) {
            (polyline as any)._path.style.cursor = "pointer";
          }
        });
        
        polyline.on("mouseout", () => {
          if ((polyline as any)._path) {
            (polyline as any)._path.style.cursor = "";
          }
        });
      }

      // Ajouter des poignées de rotation interactives
      if (onRotationEnd) {
        makePolylineRotatable(polyline, eq, map, {
          onRotationEnd: (equipment, geometry) => {
            onRotationEnd(equipment.id, geometry);
          },
        }).then((handles) => {
          // Stocker les handles sur la polyligne pour pouvoir les masquer/afficher selon le zoom
          (polyline as any)._rotationHandles = handles;
        });
      }

      // Activer le drag & drop si le handler est fourni
      if (dragDropHandlers) {
        makeEquipmentDraggable(polyline, eq, map, dragDropHandlers);
      }

      // Activer l'édition des vertices pour les polylignes auto-générées
      if (onEquipmentUpdate) {
        // Créer un équipement avec la géométrie pour makePolylineEditable
        const equipmentWithGeometry = {
          ...eq,
          geometry: {
            type: "LineString" as const,
            coordinates: coords,
          },
        };
        
        makePolylineEditable(polyline, equipmentWithGeometry, map, {
          onVertexDragEnd: (equipmentId, geometry) => {
            onEquipmentUpdate(equipmentId, { geometry });
          },
        }).then((markers) => {
          // Stocker les marqueurs de vertex sur la polyligne
          (polyline as any)._vertexMarkers = markers;
        });
      }

      equipmentMarkers.push(polyline);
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
      (marker as any)._isManaged = true;

      // Ajouter les gestionnaires de clic si onEquipmentSelect est fourni
      if (onEquipmentSelect) {
        marker.on("click", (e: any) => {
          if (e.originalEvent) {
            e.originalEvent.stopPropagation?.();
          }
          onEquipmentSelect(eq);
        });
      }

      // Activer le drag & drop si le handler est fourni
      if (dragDropHandlers) {
        makeEquipmentDraggable(marker, eq, map, dragDropHandlers);
      }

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
        // Masquer aussi les poignées de rotation si elles existent
        if ((marker as any)._rotationHandles) {
          const handles = (marker as any)._rotationHandles;
          if (handles.startHandle && map.hasLayer(handles.startHandle)) {
            map.removeLayer(handles.startHandle);
          }
          if (handles.endHandle && map.hasLayer(handles.endHandle)) {
            map.removeLayer(handles.endHandle);
          }
        }
        // Masquer aussi les vertex markers si ils existent
        if ((marker as any)._vertexMarkers) {
          const vertexMarkers = (marker as any)._vertexMarkers;
          vertexMarkers.forEach((vm: any) => {
            if (vm && map.hasLayer(vm)) {
              map.removeLayer(vm);
            }
          });
        }
      } else if (!map.hasLayer(marker)) {
        marker.addTo(map);
        // Réafficher les poignées de rotation si elles existent
        if ((marker as any)._rotationHandles) {
          const handles = (marker as any)._rotationHandles;
          if (handles.startHandle && !map.hasLayer(handles.startHandle)) {
            handles.startHandle.addTo(map);
          }
          if (handles.endHandle && !map.hasLayer(handles.endHandle)) {
            handles.endHandle.addTo(map);
          }
        }
        // Réafficher les vertex markers si ils existent
        if ((marker as any)._vertexMarkers) {
          const vertexMarkers = (marker as any)._vertexMarkers;
          vertexMarkers.forEach((vm: any) => {
            if (vm && !map.hasLayer(vm)) {
              vm.addTo(map);
            }
          });
        }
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

  // Collecter d'abord toutes les couches à supprimer
  const layersToRemove: any[] = [];

  map.eachLayer((layer: any) => {
    // Ne pas supprimer les TileLayer ni les périmètres d'événements
    if (layer instanceof L.TileLayer || layer._isPersistent) {
      return;
    }

    // Collecter markers, polylines et polygones
    if (
      layer instanceof L.Marker ||
      layer instanceof L.Polyline ||
      layer instanceof L.Polygon ||
      layer instanceof L.CircleMarker
    ) {
      layersToRemove.push(layer);
    }
  });

  // Supprimer toutes les couches collectées
  layersToRemove.forEach((layer) => {
    try {
      if (map.hasLayer(layer)) {
        map.removeLayer(layer);
      }
    } catch (e) {
      // Ignorer les erreurs si la couche est déjà supprimée
    }
  });
}

/**
 * Ajoute les markers de points d'attention à la carte
 */
export async function addAttentionPointMarkers(
  map: any,
  attentionPoints: AttentionPoint[],
): Promise<any[]> {
  const L = await import("leaflet");
  const markers: any[] = [];

  attentionPoints.forEach((point: AttentionPoint) => {
    const marker = L.marker([point.lat, point.lon], {
      icon: L.divIcon({
        className: "attention-point-marker",
        html: `<div data-attention-point-id="${point.id}" style="
          background: #FF6B00; 
          color: white;
          width: 28px; 
          height: 28px; 
          border-radius: 50%; 
          border: 2px solid white; 
          box-shadow: 0 2px 5px rgba(0,0,0,0.3); 
          position: relative; 
          z-index: 15;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          font-size: 18px;
        ">!</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    }).addTo(map);
    (marker as any)._isManaged = true;

    // Tooltip au survol
    marker.bindTooltip(point.name, {
      permanent: false,
      direction: "top",
      offset: [0, -14],
      className: "attention-point-tooltip",
    });

    // Popup avec détails
    const popupContent = `
      <div style="min-width: 200px;">
        <strong style="color: #FF6B00; font-size: 14px;">⚠️ ${point.name}</strong>
        ${point.address ? `<div style="margin-top: 8px; font-size: 12px; color: #666;">${point.address}</div>` : ""}
        ${point.comment ? `<div style="margin-top: 8px; font-size: 13px;">${point.comment}</div>` : ""}
      </div>
    `;
    marker.bindPopup(popupContent);

    // Clic droit pour supprimer
    marker.on("contextmenu", async (e: any) => {
      L.DomEvent.stopPropagation(e);
      
      const { toast } = await import("~/utils/toast");
      const confirmed = await toast.confirm(
        `Voulez-vous supprimer le point d'attention "${point.name}" ?`
      );
      
      if (confirmed) {
        try {
          const url = `${API_BASE_URL}/attention-points/${point.id}`;
          const response = await fetch(url, {
            method: "DELETE",
          });
          
          if (response.ok) {
            toast.success("Point d'attention supprimé");
            // Recharger la page pour mettre à jour la carte
            setTimeout(() => window.location.reload(), 500);
          } else {
            const errorText = await response.text();
            toast.error(`Erreur lors de la suppression: ${response.status}`);
          }
        } catch (error) {
          toast.error(`Erreur réseau: ${error}`);
        }
      }
    });

    markers.push(marker);
  });

  return markers;
}
