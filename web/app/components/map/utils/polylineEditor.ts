/**
 * Gestionnaire d'édition des vertices de polylignes avec contrainte de longueur fixe
 */

import type { BackendEquipment } from "../types";

interface EditHandlers {
  onVertexDragEnd: (equipmentId: number, geometry: any) => void;
}

/**
 * Calcule la distance en mètres entre deux points géographiques (Haversine)
 */
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Rayon de la Terre en mètres
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Calcule le bearing entre deux points
 */
function calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

  const θ = Math.atan2(y, x);
  return ((θ * 180) / Math.PI + 360) % 360;
}

/**
 * Calcule un point à une distance et un bearing donnés depuis un point de départ
 */
function destinationPoint(
  lat: number,
  lon: number,
  distanceMeters: number,
  bearingDegrees: number
): { lat: number; lng: number } {
  const R = 6371000;
  const δ = distanceMeters / R;
  const θ = (bearingDegrees * Math.PI) / 180;
  const φ1 = (lat * Math.PI) / 180;
  const λ1 = (lon * Math.PI) / 180;

  const φ2 = Math.asin(
    Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ)
  );

  const λ2 =
    λ1 +
    Math.atan2(
      Math.sin(θ) * Math.sin(δ) * Math.cos(φ1),
      Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2)
    );

  return {
    lat: (φ2 * 180) / Math.PI,
    lng: (λ2 * 180) / Math.PI,
  };
}

/**
 * Recalcule une polyligne en maintenant les longueurs de segment fixes
 * Quand un vertex est déplacé, on recalcule tous les autres points
 */
function recalculatePolylineWithFixedSegments(
  latLngs: any[],
  draggedIndex: number,
  newLatLng: any,
  segmentLengths: number[]
): any[] {
  const result = [...latLngs];
  result[draggedIndex] = newLatLng;

  // Propager vers l'avant (après le point dragué)
  for (let i = draggedIndex + 1; i < result.length; i++) {
    const prevPoint = result[i - 1];
    const segmentLength = segmentLengths[i - 1];
    
    // Calculer le bearing du point dragué vers ce point
    const bearing = calculateBearing(
      prevPoint.lat,
      prevPoint.lng,
      latLngs[i].lat,
      latLngs[i].lng
    );
    
    // Placer le point à la distance fixe dans cette direction
    const newPoint = destinationPoint(
      prevPoint.lat,
      prevPoint.lng,
      segmentLength,
      bearing
    );
    
    result[i] = newPoint;
  }

  // Propager vers l'arrière (avant le point dragué)
  for (let i = draggedIndex - 1; i >= 0; i--) {
    const nextPoint = result[i + 1];
    const segmentLength = segmentLengths[i];
    
    // Calculer le bearing de ce point vers le point suivant
    const bearing = calculateBearing(
      latLngs[i].lat,
      latLngs[i].lng,
      nextPoint.lat,
      nextPoint.lng
    );
    
    // Placer le point à la distance fixe dans la direction inverse
    const reverseBearing = (bearing + 180) % 360;
    const newPoint = destinationPoint(
      nextPoint.lat,
      nextPoint.lng,
      segmentLength,
      reverseBearing
    );
    
    result[i] = newPoint;
  }

  return result;
}

/**
 * Rend une polyligne éditable en ajoutant des marqueurs draggable sur chaque vertex
 * Les longueurs de segment sont préservées pendant l'édition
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

  // Calculer les longueurs de chaque segment
  const segmentLengths: number[] = [];
  
  // Si l'équipement a une elementLength définie, utiliser cette valeur pour tous les segments
  if (equipment.elementLength) {
    // Nombre de segments = nombre de points - 1
    for (let i = 0; i < latLngs.length - 1; i++) {
      segmentLengths.push(equipment.elementLength);
    }
  } else {
    // Sinon, calculer la longueur actuelle de chaque segment
    for (let i = 0; i < latLngs.length - 1; i++) {
      const p1 = latLngs[i];
      const p2 = latLngs[i + 1];
      const distance = haversineDistance(p1.lat, p1.lng, p2.lat, p2.lng);
      segmentLengths.push(distance);
    }
  }

  // Créer un marqueur draggable pour chaque vertex
  latLngs.forEach((latLng: any, index: number) => {
    const vertexMarker = L.circleMarker(latLng, {
      radius: 6,
      color: "#8A33A6",
      fillColor: "#FFFFFF",
      fillOpacity: 1,
      weight: 2,
      interactive: true,
      draggable: false,
    } as any);
    
    // Ajouter le marker à la carte seulement si le zoom est suffisant
    const currentZoom = map.getZoom();
    if (currentZoom >= 16) {
      vertexMarker.addTo(map);
    }
    (vertexMarker as any)._isManaged = true;

    let isDragging = false;

    vertexMarker.on("mousedown", (e: any) => {
      isDragging = true;
      map.dragging.disable();
      e.originalEvent?.stopPropagation?.();
      e.originalEvent?.preventDefault?.();

      vertexMarker.setStyle({
        radius: 8,
        color: "#FFFFFF",
        fillColor: "#8A33A6",
      });
    });

    const onMapMouseMove = (e: any) => {
      if (!isDragging) return;

      // Recalculer toute la polyligne avec les contraintes de longueur fixe
      const newLatLngs = recalculatePolylineWithFixedSegments(
        latLngs,
        index,
        e.latlng,
        segmentLengths
      );

      // Mettre à jour tous les marqueurs
      vertexMarkers.forEach((marker, i) => {
        marker.setLatLng(newLatLngs[i]);
      });

      // Mettre à jour la polyligne
      polyline.setLatLngs(newLatLngs);
      
      // Mettre à jour latLngs pour la prochaine itération
      for (let i = 0; i < latLngs.length; i++) {
        latLngs[i] = newLatLngs[i];
      }
    };

    const onMapMouseUp = (e: any) => {
      if (!isDragging) return;

      isDragging = false;
      map.dragging.enable();

      vertexMarker.setStyle({
        radius: 6,
        color: "#8A33A6",
        fillColor: "#FFFFFF",
      });

      const finalLatLngs = polyline.getLatLngs();
      const coordinates = finalLatLngs.map((ll: any) => [ll.lng, ll.lat]);

      const newGeometry = {
        type: "LineString",
        coordinates: coordinates,
      };

      handlers.onVertexDragEnd(equipment.id, newGeometry);

      map.off("mousemove", onMapMouseMove);
      map.off("mouseup", onMapMouseUp);
    };

    vertexMarker.on("mousedown", () => {
      map.on("mousemove", onMapMouseMove);
      map.on("mouseup", onMapMouseUp);
    });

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
