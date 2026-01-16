import type { BackendEquipment } from "../types";

export interface DragDropHandlers {
  onUpdate: (equipmentId: number, data: { lat?: number; lon?: number; geometry?: any }) => void;
}

/**
 * Active le drag & drop et la rotation pour un marker ou une polyline d'équipement
 */
export async function makeEquipmentDraggable(
  layer: any,
  equipment: BackendEquipment,
  map: any,
  handlers: DragDropHandlers
) {
  const L = await import("leaflet");
  
  let isDragging = false;
  let isRotating = false;
  let dragStartLatLng: any = null;
  let rotationPivot: any = null; // Point fixe pendant la rotation
  let rotatingEndIndex = -1; // 0 = début, length-1 = fin
  
  // Pour les polylines avec géométrie
  const isPolyline = layer instanceof L.Polyline && !(layer instanceof L.Polygon);
  
  // Récupérer les handles de rotation s'ils existent (créés par polylineRotation.ts)
  const rotationHandles = (layer as any)._rotationHandles;
  const startHandle = rotationHandles?.startHandle || null;
  const endHandle = rotationHandles?.endHandle || null;
  
  /**
   * Calculer la distance entre deux points en pixels
   */
  function getDistanceInPixels(latlng1: any, latlng2: any): number {
    const point1 = map.latLngToContainerPoint(latlng1);
    const point2 = map.latLngToContainerPoint(latlng2);
    const dx = point2.x - point1.x;
    const dy = point2.y - point1.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  
  /**
   * Vérifier si on clique près d'une extrémité (dans un rayon de 15px)
   */
  function isNearEndpoint(clickLatLng: any, endpointLatLng: any): boolean {
    return getDistanceInPixels(clickLatLng, endpointLatLng) < 15;
  }
  
  /**
   * Calculer l'angle entre deux points
   */
  function calculateAngle(center: any, point: any): number {
    const dx = point.lng - center.lng;
    const dy = point.lat - center.lat;
    return Math.atan2(dy, dx) * (180 / Math.PI);
  }
  
  /**
   * Faire pivoter un point autour d'un pivot
   */
  function rotatePointAroundPivot(point: any, pivot: any, angle: number): any {
    const angleRad = (angle * Math.PI) / 180;
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    
    const dx = point.lng - pivot.lng;
    const dy = point.lat - pivot.lat;
    
    return L.latLng(
      pivot.lat + dy * cos - dx * sin,
      pivot.lng + dx * cos + dy * sin
    );
  }
  
  /**
   * Faire pivoter une polyline en déplaçant une extrémité autour de l'autre
   */
  function rotatePolylineByEndpoint(newEndpointLatLng: any) {
    if (!isPolyline || rotatingEndIndex === -1 || !rotationPivot) return;
    
    const currentLatLngs = layer.getLatLngs() as any[];
    if (currentLatLngs.length < 2) return;
    
    // Calculer l'angle de rotation
    const originalEndpoint = rotatingEndIndex === 0 ? currentLatLngs[0] : currentLatLngs[currentLatLngs.length - 1];
    const originalAngle = calculateAngle(rotationPivot, originalEndpoint);
    const newAngle = calculateAngle(rotationPivot, newEndpointLatLng);
    const rotationAngle = newAngle - originalAngle;
    
    // Faire pivoter tous les points autour du pivot
    const newLatLngs = currentLatLngs.map((ll: any) => {
      if (ll === rotationPivot) return ll; // Le pivot ne bouge pas
      return rotatePointAroundPivot(ll, rotationPivot, rotationAngle);
    });
    
    layer.setLatLngs(newLatLngs);
    
    // Mettre à jour les handles visuels
    if (startHandle && endHandle) {
      startHandle.setLatLng(newLatLngs[0]);
      endHandle.setLatLng(newLatLngs[newLatLngs.length - 1]);
    }
  }
  
  /**
   * Déplacer une polyline
   */
  function movePolyline(offsetLat: number, offsetLng: number) {
    const currentLatLngs = layer.getLatLngs();
    const newLatLngs = currentLatLngs.map((ll: any) => 
      L.latLng(ll.lat + offsetLat, ll.lng + offsetLng)
    );
    layer.setLatLngs(newLatLngs);
    
    // Mettre à jour les handles visuels
    if (startHandle && endHandle) {
      startHandle.setLatLng(newLatLngs[0]);
      endHandle.setLatLng(newLatLngs[newLatLngs.length - 1]);
    }
  }
  
  /**
   * Gestionnaire mousedown sur les handles de rotation
   */
  function onHandleMouseDown(e: any, endIndex: number) {
    L.DomEvent.stopPropagation(e);
    L.DomEvent.preventDefault(e);
    
    const latLngs = layer.getLatLngs();
    if (latLngs.length < 2) return;
    
    isRotating = true;
    isDragging = false;
    rotatingEndIndex = endIndex;
    rotationPivot = endIndex === 0 ? latLngs[latLngs.length - 1] : latLngs[0];
    
    // Désactiver le drag de la carte mais garder le zoom
    map.dragging.disable();
    map.doubleClickZoom.disable();
    
    layer.setStyle({ weight: 6, color: "#FF6B6B" });
  }
  
  /**
   * Gestionnaire mousedown sur la polyligne (déplacement)
   */
  function onMouseDown(e: any) {
    L.DomEvent.stopPropagation(e);
    L.DomEvent.preventDefault(e);
    
    // Mode déplacement (on peut cliquer n'importe où sur la polyligne)
    isDragging = true;
    isRotating = false;
    dragStartLatLng = e.latlng;
    
    // Désactiver le drag de la carte mais garder le zoom
    map.dragging.disable();
    map.doubleClickZoom.disable();
    
    if (isPolyline) {
      layer.setStyle({ weight: 6, color: "#4ECDC4" });
    }
  }
  
  /**
   * Gestionnaire mousemove
   */
  function onMouseMove(e: any) {
    if (!isDragging && !isRotating) return;
    
    L.DomEvent.stopPropagation(e);
    
    if (isRotating && isPolyline) {
      // Rotation en déplaçant l'extrémité
      rotatePolylineByEndpoint(e.latlng);
    } else if (isDragging) {
      // Déplacement
      const offsetLat = e.latlng.lat - dragStartLatLng.lat;
      const offsetLng = e.latlng.lng - dragStartLatLng.lng;
      
      if (isPolyline) {
        movePolyline(offsetLat, offsetLng);
      } else {
        // Pour un simple marker
        layer.setLatLng(e.latlng);
      }
      
      dragStartLatLng = e.latlng;
    }
  }
  
  /**
   * Gestionnaire mouseup
   */
  function onMouseUp(e: any) {
    if (!isDragging && !isRotating) return;
    
    L.DomEvent.stopPropagation(e);
    
    // Réactiver le drag de la carte SANS modifier le zoom
    map.dragging.enable();
    map.doubleClickZoom.enable();
    
    // Restaurer le style
    if (isPolyline) {
      layer.setStyle({ weight: 4, color: "#8A33A6" });
    }
    
    // Sauvegarder les nouvelles coordonnées
    if (isPolyline) {
      const latLngs = layer.getLatLngs() as any[];
      const coordinates = latLngs.map((ll: any) => [ll.lng, ll.lat]);
      
      handlers.onUpdate(equipment.id, {
        lat: (latLngs[0] as any).lat,
        lon: (latLngs[0] as any).lng,
        geometry: {
          type: "LineString",
          coordinates,
        },
      });
    } else {
      const latLng = layer.getLatLng();
      handlers.onUpdate(equipment.id, {
        lat: latLng.lat,
        lon: latLng.lng,
      });
    }
    
    isDragging = false;
    isRotating = false;
    rotatingEndIndex = -1;
    rotationPivot = null;
  }
  
  // Attacher les événements
  layer.on("mousedown", onMouseDown);
  map.on("mousemove", onMouseMove);
  map.on("mouseup", onMouseUp);
  
  // Les handles de rotation sont maintenant gérés par polylineRotation.ts
  // (cercles verts aux extrémités)
  
  // Changer le curseur au survol
  layer.on("mouseover", () => {
    if (layer._path) {
      layer._path.style.cursor = "move";
    }
  });
  
  layer.on("mouseout", () => {
    if (layer._path && !isDragging && !isRotating) {
      layer._path.style.cursor = "pointer";
    }
  });
  
  // Ajouter un tooltip pour indiquer le déplacement
  const existingTooltip = layer.getTooltip();
  if (existingTooltip) {
    const content = existingTooltip.getContent();
    layer.unbindTooltip();
    layer.bindTooltip(
      `${content}<br><em style="color: #4ECDC4;">Glisser pour déplacer</em>`,
      { sticky: true, permanent: false }
    );
  }
  
  // Retourner une fonction de nettoyage
  return () => {
    layer.off("mousedown", onMouseDown);
    map.off("mousemove", onMouseMove);
    map.off("mouseup", onMouseUp);
    
    // Nettoyer les handles et leurs événements
    if (startHandle) {
      startHandle.off('mousedown');
      map.removeLayer(startHandle);
    }
    if (endHandle) {
      endHandle.off('mousedown');
      map.removeLayer(endHandle);
    }
  };
}
