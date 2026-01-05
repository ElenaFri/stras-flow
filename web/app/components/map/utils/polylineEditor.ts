/**
 * Gestionnaire d'édition des vertices de polylignes
 */

import type { BackendEquipment } from "../types";

interface EditHandlers {
  onVertexDragEnd: (equipmentId: number, geometry: any) => void;
}

/**
 * Rend une polyligne éditable en ajoutant des marqueurs draggable sur chaque vertex
 */
export async function makePolylineEditable(
  polyline: any,
  equipment: BackendEquipment,
  map: any,
  handlers: EditHandlers
): Promise<any[]> {
  const L = await import("leaflet");
  const vertexMarkers: any[] = [];
  const latLngs = polyline.getLatLngs();

  // Créer un marqueur draggable pour chaque vertex
  latLngs.forEach((latLng: any, index: number) => {
    const vertexMarker = L.circleMarker(latLng, {
      radius: 6,
      color: "#8A33A6",
      fillColor: "#FFFFFF",
      fillOpacity: 1,
      weight: 2,
      interactive: true,
      draggable: false, // On va gérer le drag manuellement
    } as any).addTo(map);

    // Variables pour le drag
    let isDragging = false;
    let dragStartLatLng: any = null;

    // Événement mousedown sur le vertex
    vertexMarker.on("mousedown", (e: any) => {
      isDragging = true;
      dragStartLatLng = vertexMarker.getLatLng();
      map.dragging.disable();
      e.originalEvent?.stopPropagation?.();
      e.originalEvent?.preventDefault?.();

      // Changer l'apparence pendant le drag
      vertexMarker.setStyle({
        radius: 8,
        color: "#FFFFFF",
        fillColor: "#8A33A6",
      });
    });

    // Événement mousemove sur la carte
    const onMapMouseMove = (e: any) => {
      if (!isDragging) return;

      // Mettre à jour la position du marqueur
      vertexMarker.setLatLng(e.latlng);

      // Mettre à jour la polyligne
      const newLatLngs = [...latLngs];
      newLatLngs[index] = e.latlng;
      polyline.setLatLngs(newLatLngs);
    };

    // Événement mouseup sur la carte
    const onMapMouseUp = (e: any) => {
      if (!isDragging) return;

      isDragging = false;
      map.dragging.enable();

      // Restaurer l'apparence
      vertexMarker.setStyle({
        radius: 6,
        color: "#8A33A6",
        fillColor: "#FFFFFF",
      });

      // Récupérer les nouvelles coordonnées
      const finalLatLngs = polyline.getLatLngs();
      
      // Convertir en format GeoJSON [lon, lat]
      const coordinates = finalLatLngs.map((ll: any) => [ll.lng, ll.lat]);

      // Créer la nouvelle géométrie
      const newGeometry = {
        type: "LineString",
        coordinates: coordinates,
      };

      // Notifier le changement
      handlers.onVertexDragEnd(equipment.id, newGeometry);

      // Nettoyer les événements
      map.off("mousemove", onMapMouseMove);
      map.off("mouseup", onMapMouseUp);
    };

    // Attacher les événements de drag à la carte
    vertexMarker.on("mousedown", () => {
      map.on("mousemove", onMapMouseMove);
      map.on("mouseup", onMapMouseUp);
    });

    // Changement de curseur au survol
    vertexMarker.on("mouseover", () => {
      if ((vertexMarker as any)._path) {
        (vertexMarker as any)._path.style.cursor = "move";
      }
    });

    vertexMarker.on("mouseout", () => {
      if (!isDragging && (vertexMarker as any)._path) {
        (vertexMarker as any)._path.style.cursor = "";
      }
    });

    vertexMarkers.push(vertexMarker);
  });

  return vertexMarkers;
}

/**
 * Supprime les marqueurs de vertex d'édition
 */
export function removeVertexMarkers(vertexMarkers: any[], map: any): void {
  vertexMarkers.forEach((marker) => {
    map.removeLayer(marker);
  });
}
