/**
 * Gère le dessin de zones/géométries directement sur la carte principale
 */

let drawingPoints: number[][] = [];
let polygonLayer: any = null;
let markersLayer: any = null;
let isLineString: boolean = false;

export function startZoneDrawing(map: any, L: any, lineString: boolean = false) {
  // Créer les layers de dessin s'ils n'existent pas
  if (!polygonLayer) {
    polygonLayer = L.layerGroup().addTo(map);
  }
  if (!markersLayer) {
    markersLayer = L.layerGroup().addTo(map);
  }
  
  drawingPoints = [];
  isLineString = lineString;
  polygonLayer.clearLayers();
  markersLayer.clearLayers();
}

export function addDrawingPoint(point: [number, number], map: any, L: any): boolean {
  // point est [lng, lat] au format GeoJSON
  
  // Pour les polygones (zones): vérifier si on clique près du premier point pour fermer
  if (!isLineString && drawingPoints.length >= 3) {
    const firstPoint = drawingPoints[0];
    const firstPointLatLng = L.latLng(firstPoint[1], firstPoint[0]);
    const clickedLatLng = L.latLng(point[1], point[0]);
    
    const firstPointPixel = map.latLngToContainerPoint(firstPointLatLng);
    const clickedPixel = map.latLngToContainerPoint(clickedLatLng);
    const pixelDistance = Math.sqrt(
      Math.pow(firstPointPixel.x - clickedPixel.x, 2) +
      Math.pow(firstPointPixel.y - clickedPixel.y, 2)
    );

    // Si clic à moins de 100 pixels du premier point, terminer le polygone
    if (pixelDistance < 100) {
      return true; // Signal pour terminer le dessin
    }
  }
  
  // Ajouter le point
  drawingPoints.push(point);
  redrawPolygon(map, L);
  
  return false; // Continuer le dessin
}

// Nouvelle fonction pour terminer manuellement un parcours
export function finishLineString(): boolean {
  // Un parcours doit avoir au moins 2 points
  return isLineString && drawingPoints.length >= 2;
}

function redrawPolygon(map: any, L: any) {
  if (!polygonLayer || !markersLayer) return;
  
  polygonLayer.clearLayers();
  markersLayer.clearLayers();
  
  // Dessiner les marqueurs
  drawingPoints.forEach((pt, index) => {
    const isFirstPoint = index === 0;
    const isLastPoint = index === drawingPoints.length - 1;
    
    // Pour les polygones: mettre le premier point en jaune si on a 3+ points
    // Pour les LineString: mettre le dernier point en vert si on a 2+ points
    let markerColor = "#8A33A6";
    let markerRadius = 6;
    let markerWeight = 2;
    let popupText = `Point ${index + 1}`;
    
    if (!isLineString && isFirstPoint && drawingPoints.length >= 3) {
      markerColor = "#D8B51E";
      markerRadius = 12;
      markerWeight = 4;
      popupText = "Point 1 (cliquer pour fermer)";
    } else if (isLineString && isLastPoint && drawingPoints.length >= 2) {
      markerColor = "#4CAF50";
      markerRadius = 10;
      markerWeight = 3;
      popupText = `Point ${index + 1} (Entrée ou double-clic pour terminer)`;
    }
    
    const marker = L.circleMarker([pt[1], pt[0]], {
      radius: markerRadius,
      fillColor: markerColor,
      color: "#fff",
      weight: markerWeight,
      opacity: 1,
      fillOpacity: 1,
    }).addTo(markersLayer);

    marker.bindPopup(popupText);
  });

  // Dessiner le polygone ou la ligne
  if (isLineString && drawingPoints.length >= 2) {
    // Dessiner une polyline pour les parcours
    const leafletCoords = drawingPoints.map(([lng, lat]) => [lat, lng]);
    L.polyline(leafletCoords, {
      color: "#8A33A6",
      weight: 3,
    }).addTo(polygonLayer);
  } else if (!isLineString && drawingPoints.length >= 3) {
    // Dessiner un polygone pour les zones
    const leafletCoords = drawingPoints.map(([lng, lat]) => [lat, lng]);
    L.polygon(leafletCoords, {
      color: "#8A33A6",
      fillColor: "#C997EA",
      fillOpacity: 0.3,
      weight: 2,
    }).addTo(polygonLayer);
  } else if (drawingPoints.length === 2) {
    // Dessiner une ligne entre les 2 premiers points
    const leafletCoords = drawingPoints.map(([lng, lat]) => [lat, lng]);
    L.polyline(leafletCoords, {
      color: "#8A33A6",
      weight: 2,
      dashArray: "5, 5",
    }).addTo(polygonLayer);
  }
}

export function getDrawingPoints(): number[][] {
  return drawingPoints;
}

export function clearZoneDrawing(map: any) {
  if (polygonLayer) {
    polygonLayer.clearLayers();
  }
  if (markersLayer) {
    markersLayer.clearLayers();
  }
  drawingPoints = [];
}

export function finalizeZoneDrawing(): number[][] {
  // Pour les parcours: retourner les points tels quels
  // Pour les polygones: répéter le premier point à la fin pour GeoJSON
  if (isLineString) {
    return drawingPoints;
  } else {
    return [...drawingPoints, drawingPoints[0]];
  }
}
