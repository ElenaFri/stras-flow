/**
 * Utilitaires pour la rotation interactive des polylignes par déplacement des extrémités
 */

import { calculateBearing, rotatePolyline } from "./geometryRotation";
import type { BackendEquipment } from "../types";

interface RotationHandlers {
  onRotationStart?: (equipment: BackendEquipment) => void;
  onRotationChange?: (equipment: BackendEquipment, angle: number) => void;
  onRotationEnd?: (equipment: BackendEquipment, geometry: any) => void;
}

/**
 * Rend une polyligne rotative en ajoutant des poignées aux extrémités
 */
export async function makePolylineRotatable(
  polyline: any,
  equipment: BackendEquipment,
  map: any,
  handlers: RotationHandlers
): Promise<{ startHandle: any; endHandle: any }> {
  const L = await import("leaflet");
  
  const latLngs = polyline.getLatLngs();
  if (latLngs.length < 2) {
    throw new Error("La polyligne doit avoir au moins 2 points");
  }

  const startPos = latLngs[0];
  const endPos = latLngs[latLngs.length - 1];

  // Créer des marqueurs draggables aux extrémités
  const createHandle = (position: any, isStart: boolean) => {
    const handle = L.marker(position, {
      icon: L.divIcon({
        className: 'rotation-handle',
        html: `<div style="
          width: 16px;
          height: 16px;
          background: #FF6B35;
          border: 2px solid white;
          border-radius: 50%;
          cursor: grab;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        "></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      }),
      draggable: true,
      autoPan: false,
    } as any);
    
    // Empêcher le double-clic de zoomer
    handle.on('dblclick', (e: any) => {
      L.DomEvent.stopPropagation(e);
    });
    
    // N'ajouter à la carte que si le zoom est suffisant (>= 16)
    const currentZoom = map.getZoom();
    if (currentZoom >= 16) {
      handle.addTo(map);
    }
    
    (handle as any)._isManaged = true;
    return handle;
  };

  const startHandle = createHandle(startPos, true);
  const endHandle = createHandle(endPos, false);

  // Variables pour le suivi de la rotation
  let isRotating = false;
  let rotatingFromStart = false; // Indique si on tourne depuis le début ou la fin
  let originalCoords: [number, number][] = [];
  
  // Convertir les latLngs en coordonnées [lon, lat]
  if (equipment.geometry?.type === "LineString" && equipment.geometry.coordinates.length >= 2) {
    originalCoords = equipment.geometry.coordinates;
  } else {
    // Convertir les latLngs Leaflet en [lon, lat]
    originalCoords = latLngs.map((ll: any) => [ll.lng, ll.lat]);
  }

  // Fonction pour mettre à jour la rotation en fonction du déplacement d'une poignée
  const updateRotation = (newLatLng: any, fromStart: boolean) => {
    const newPoint: [number, number] = [newLatLng.lng, newLatLng.lat];
    
    // Déterminer le pivot et le point de référence selon quelle poignée est déplacée
    const pivot = fromStart ? originalCoords[originalCoords.length - 1] : originalCoords[0];
    const originalPoint = fromStart ? originalCoords[0] : originalCoords[originalCoords.length - 1];
    
    // Calculer l'angle entre le pivot et la nouvelle position
    const newBearing = calculateBearing(pivot, newPoint);
    const originalBearing = calculateBearing(pivot, originalPoint);
    
    let angleDiff = newBearing - originalBearing;
    
    // Normaliser l'angle entre -180 et 180
    while (angleDiff > 180) angleDiff -= 360;
    while (angleDiff < -180) angleDiff += 360;
    
    // Appliquer la rotation autour du bon pivot
    let rotatedCoords: [number, number][];
    if (fromStart) {
      // Si on tourne depuis le début, on inverse les coordonnées, on applique la rotation, puis on ré-inverse
      const reversedCoords = [...originalCoords].reverse();
      const rotated = rotatePolyline(reversedCoords, angleDiff);
      rotatedCoords = rotated.reverse();
    } else {
      // Rotation normale depuis la fin
      rotatedCoords = rotatePolyline(originalCoords, angleDiff);
    }
    
    // Mettre à jour la polyligne
    const newLatLngs = rotatedCoords.map(([lon, lat]) => [lat, lon] as [number, number]);
    polyline.setLatLngs(newLatLngs);
    
    // Mettre à jour les positions des deux poignées
    startHandle.setLatLng(newLatLngs[0]);
    endHandle.setLatLng(newLatLngs[newLatLngs.length - 1]);
    
    // Notifier le changement
    if (handlers.onRotationChange) {
      handlers.onRotationChange(equipment, angleDiff);
    }
    
    return { angle: angleDiff, coords: rotatedCoords };
  };

  // Gestionnaires de drag pour les deux poignées
  let currentRotation: { angle: number; coords: [number, number][] } | null = null;
  
  // Fonction helper pour changer le curseur
  const setCursor = (handle: any, cursor: string) => {
    const handleDiv = handle.getElement();
    if (handleDiv) {
      const innerDiv = handleDiv.querySelector('div') as HTMLElement;
      if (innerDiv) {
        innerDiv.style.cursor = cursor;
      }
    }
  };
  
  // Gestionnaires pour la poignée de DÉBUT (tourne autour de la fin)
  startHandle.on("dragstart", (e: any) => {
    L.DomEvent.stopPropagation(e);
    isRotating = true;
    rotatingFromStart = true;
    if (handlers.onRotationStart) {
      handlers.onRotationStart(equipment);
    }
    setCursor(startHandle, 'grabbing');
    polyline.setStyle({ color: "#FF6B35", dashArray: "10, 5" });
  });

  startHandle.on("drag", (e: any) => {
    L.DomEvent.stopPropagation(e);
    if (isRotating && rotatingFromStart) {
      const newLatLng = e.target.getLatLng();
      currentRotation = updateRotation(newLatLng, true);
    }
  });

  startHandle.on("dragend", (e: any) => {
    L.DomEvent.stopPropagation(e);
    if (isRotating && rotatingFromStart) {
      isRotating = false;
      rotatingFromStart = false;
      setCursor(startHandle, 'grab');
      polyline.setStyle({ color: "#8A33A6", dashArray: null });
      
      if (currentRotation && handlers.onRotationEnd) {
        const updatedGeometry = {
          type: "LineString" as const,
          coordinates: currentRotation.coords,
        };
        handlers.onRotationEnd(equipment, updatedGeometry);
      }
      
      currentRotation = null;
    }
  });
  
  // Gestionnaires pour la poignée de FIN (tourne autour du début)
  endHandle.on("dragstart", (e: any) => {
    L.DomEvent.stopPropagation(e);
    isRotating = true;
    rotatingFromStart = false;
    if (handlers.onRotationStart) {
      handlers.onRotationStart(equipment);
    }
    setCursor(endHandle, 'grabbing');
    polyline.setStyle({ color: "#FF6B35", dashArray: "10, 5" });
  });

  endHandle.on("drag", (e: any) => {
    L.DomEvent.stopPropagation(e);
    if (isRotating && !rotatingFromStart) {
      const newLatLng = e.target.getLatLng();
      currentRotation = updateRotation(newLatLng, false);
    }
  });

  endHandle.on("dragend", (e: any) => {
    L.DomEvent.stopPropagation(e);
    if (isRotating && !rotatingFromStart) {
      isRotating = false;
      setCursor(endHandle, 'grab');
      polyline.setStyle({ color: "#8A33A6", dashArray: null });
      
      if (currentRotation && handlers.onRotationEnd) {
        const updatedGeometry = {
          type: "LineString" as const,
          coordinates: currentRotation.coords,
        };
        handlers.onRotationEnd(equipment, updatedGeometry);
      }
      
      currentRotation = null;
    }
  });

  return { startHandle, endHandle };
}

/**
 * Supprime les poignées de rotation d'une polyligne
 */
export function removeRotationHandles(map: any, handles: { startHandle: any; endHandle: any }) {
  if (handles.startHandle) {
    map.removeLayer(handles.startHandle);
  }
  if (handles.endHandle) {
    map.removeLayer(handles.endHandle);
  }
}
