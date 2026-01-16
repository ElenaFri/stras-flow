import { useEffect, useRef, useState } from "react";

interface ZoneDrawingMapProps {
  onZoneDrawn: (coordinates: number[][]) => void;
  initialZone?: number[][];
  geometryType?: "Polygon" | "LineString";
}

export function ZoneDrawingMap({
  onZoneDrawn,
  initialZone,
  geometryType = "Polygon",
}: ZoneDrawingMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const polygonLayerRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const LRef = useRef<any>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const isDrawingRef = useRef(false);
  const [points, setPoints] = useState<number[][]>(initialZone || []);
  const pointsRef = useRef<number[][]>(initialZone || []);

  useEffect(() => {
    async function initMap() {
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      LRef.current = L.default || L;

      if (!mapContainerRef.current) return;

      // Créer la carte centrée sur Strasbourg
      const bounds = LRef.current.latLngBounds(
        LRef.current.latLng(48.5, 7.65),
        LRef.current.latLng(48.65, 7.85),
      );

      mapRef.current = LRef.current.map(mapContainerRef.current, {
        center: [48.5734, 7.7521],
        zoom: 14,
        zoomControl: true,
        maxBounds: bounds,
        maxBoundsViscosity: 1.0,
      });

      LRef.current
        .tileLayer("/tiles/{z}/{x}/{y}.png", {
          maxZoom: 20,
          minZoom: 15,
          attribution: "© OSM - Strasbourg",
        })
        .addTo(mapRef.current);

      polygonLayerRef.current = LRef.current.layerGroup().addTo(mapRef.current);
      markersLayerRef.current = LRef.current.layerGroup().addTo(mapRef.current);

      // Afficher la zone initiale si elle existe
      if (initialZone && initialZone.length > 0) {
        drawPolygon(initialZone);
      }

      // Gérer les clics sur la carte
      mapRef.current.on("click", (e: any) => {
        if (!isDrawingRef.current) return;

        // Stocker en format GeoJSON [lng, lat] directement
        const clickedPoint = [e.latlng.lng, e.latlng.lat];

        // Pour les polygones: vérifier si on clique sur le premier point (au moins 3 points)
        if (geometryType === "Polygon" && pointsRef.current.length >= 3) {
          const firstPoint = pointsRef.current[0];
          const firstPointLatLng = LRef.current.latLng(firstPoint[1], firstPoint[0]);
          const clickedLatLng = LRef.current.latLng(e.latlng.lat, e.latlng.lng);
          
          // Calculer la distance en pixels sur la carte actuelle
          const firstPointPixel = mapRef.current.latLngToContainerPoint(firstPointLatLng);
          const clickedPixel = mapRef.current.latLngToContainerPoint(clickedLatLng);
          const pixelDistance = Math.sqrt(
            Math.pow(firstPointPixel.x - clickedPixel.x, 2) +
            Math.pow(firstPointPixel.y - clickedPixel.y, 2)
          );

          // Rayon de 100 pixels pour une meilleure sensibilité, indépendant du zoom
          if (pixelDistance < 100) {
            setIsDrawing(false);
            isDrawingRef.current = false;
            // GeoJSON requiert que le premier et dernier point soient identiques pour un Polygon
            const closedPolygon = [...pointsRef.current, pointsRef.current[0]];
            onZoneDrawn(closedPolygon);
            return;
          }
        }

        // Ajouter le nouveau point
        const newPoints = [...pointsRef.current, clickedPoint];
        pointsRef.current = newPoints;
        setPoints(newPoints);
        drawPolygon(newPoints);
      });

      // Gérer la touche Enter pour terminer un LineString
      const handleKeyPress = (e: KeyboardEvent) => {
        if (e.key === "Enter" && isDrawingRef.current && geometryType === "LineString" && pointsRef.current.length >= 2) {
          setIsDrawing(false);
          isDrawingRef.current = false;
          // Pour LineString, pas besoin de fermer la géométrie
          onZoneDrawn(pointsRef.current);
        }
      };

      document.addEventListener("keydown", handleKeyPress);

      // Retourner une fonction de nettoyage pour supprimer le listener
      return () => {
        document.removeEventListener("keydown", handleKeyPress);
      };
    }

    function drawPolygon(pts: number[][]) {
      if (!LRef.current || !polygonLayerRef.current || !markersLayerRef.current)
        return;

      polygonLayerRef.current.clearLayers();
      markersLayerRef.current.clearLayers();

      // pts est en format GeoJSON [lng, lat], convertir en Leaflet [lat, lng] pour l'affichage
      // Dessiner les marqueurs
      pts.forEach((pt, index) => {
        const isFirstPoint = index === 0;
        const marker = LRef.current
          .circleMarker([pt[1], pt[0]], {
            // Inverser pour Leaflet
            radius: isFirstPoint && pts.length >= 3 && geometryType === "Polygon" ? 12 : 6,
            fillColor: isFirstPoint && pts.length >= 3 && geometryType === "Polygon" ? "#D8B51E" : "#8A33A6",
            color: "#fff",
            weight: isFirstPoint && pts.length >= 3 && geometryType === "Polygon" ? 4 : 2,
            opacity: 1,
            fillOpacity: isFirstPoint && pts.length >= 3 && geometryType === "Polygon" ? 1 : 0.8,
          })
          .addTo(markersLayerRef.current);

        marker.bindPopup(
          isFirstPoint && pts.length >= 3 && geometryType === "Polygon"
            ? `Point 1 (cliquer pour fermer)`
            : `Point ${index + 1}`,
        );
      });

      // Dessiner le polygone ou la ligne selon le type de géométrie
      if (geometryType === "LineString") {
        // Pour LineString: dessiner une ligne si au moins 2 points
        if (pts.length >= 2) {
          const leafletCoords = pts.map(([lng, lat]) => [lat, lng]); // Inverser pour Leaflet
          LRef.current
            .polyline(leafletCoords, {
              color: "#8A33A6",
              weight: 3,
            })
            .addTo(polygonLayerRef.current);
        }
      } else {
        // Pour Polygon: dessiner le polygone si au moins 3 points
        if (pts.length >= 3) {
          const leafletCoords = pts.map(([lng, lat]) => [lat, lng]); // Inverser pour Leaflet
          LRef.current
            .polygon(leafletCoords, {
              color: "#8A33A6",
              fillColor: "#C997EA",
              fillOpacity: 0.3,
              weight: 2,
            })
            .addTo(polygonLayerRef.current);
        } else if (pts.length === 2) {
          // Dessiner une ligne entre les 2 points
          const leafletCoords = pts.map(([lng, lat]) => [lat, lng]); // Inverser pour Leaflet
          LRef.current
            .polyline(leafletCoords, {
              color: "#8A33A6",
              weight: 2,
              dashArray: "5, 5",
            })
            .addTo(polygonLayerRef.current);
        }
      }
    }

    initMap();

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
      }
    };
  }, []);

  const handleStartDrawing = () => {
    setIsDrawing(true);
    isDrawingRef.current = true;
    setPoints([]);
    pointsRef.current = [];
  };

  const handleClearPoints = () => {
    setPoints([]);
    pointsRef.current = [];
    setIsDrawing(false);
    isDrawingRef.current = false;
    if (polygonLayerRef.current) polygonLayerRef.current.clearLayers();
    if (markersLayerRef.current) markersLayerRef.current.clearLayers();
  };

  const handleValidatePolygon = () => {
    const minPoints = geometryType === "LineString" ? 2 : 3;
    if (pointsRef.current.length >= minPoints) {
      setIsDrawing(false);
      isDrawingRef.current = false;
      if (geometryType === "Polygon") {
        // GeoJSON requiert que le premier et dernier point soient identiques pour un Polygon
        const closedPolygon = [...pointsRef.current, pointsRef.current[0]];
        onZoneDrawn(closedPolygon);
      } else {
        // Pour LineString, pas besoin de fermer la géométrie
        onZoneDrawn(pointsRef.current);
      }
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <div
        ref={mapContainerRef}
        style={{
          width: "100%",
          height: "400px",
          borderRadius: "8px",
          border: "2px solid #8A33A6",
          overflow: "hidden",
        }}
      />
      <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
        {!isDrawing && points.length === 0 && (
          <button
            type="button"
            onClick={handleStartDrawing}
            style={{
              padding: "8px 16px",
              background: "#8A33A6",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontWeight: "bold",
              fontSize: "14px",
            }}
          >
            Commencer le dessin
          </button>
        )}
        {isDrawing && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={handleClearPoints}
                style={{
                  padding: "8px 16px",
                  background: "#e0e0e0",
                  color: "#2E2E2E",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: "bold",
                  fontSize: "14px",
                }}
              >
                Effacer
              </button>
              {((geometryType === "Polygon" && points.length >= 3) || 
                (geometryType === "LineString" && points.length >= 2)) && (
                <button
                  type="button"
                  onClick={handleValidatePolygon}
                  style={{
                    padding: "8px 16px",
                    background: "#4CAF50",
                    color: "white",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontWeight: "bold",
                    fontSize: "14px",
                  }}
                >
                  {geometryType === "LineString" ? "Valider le parcours" : "Valider la zone"}
                </button>
              )}
            </div>
            {geometryType === "Polygon" && points.length >= 3 && (
              <p
                style={{
                  margin: 0,
                  fontSize: "13px",
                  color: "#8A33A6",
                  fontWeight: "bold",
                }}
              >
                Cliquez sur le point jaune OU sur "Valider la zone"
              </p>
            )}
            {geometryType === "LineString" && points.length >= 2 && (
              <p
                style={{
                  margin: 0,
                  fontSize: "13px",
                  color: "#8A33A6",
                  fontWeight: "bold",
                }}
              >
                Appuyez sur Entrée OU sur "Valider le parcours"
              </p>
            )}
            {geometryType === "Polygon" && points.length > 0 && points.length < 3 && (
              <p
                style={{
                  margin: 0,
                  fontSize: "13px",
                  color: "#666",
                }}
              >
                {points.length} point(s) - minimum 3 requis
              </p>
            )}
            {geometryType === "LineString" && points.length === 1 && (
              <p
                style={{
                  margin: 0,
                  fontSize: "13px",
                  color: "#666",
                }}
              >
                1 point - minimum 2 requis
              </p>
            )}
          </div>
        )}
        {!isDrawing && ((geometryType === "Polygon" && points.length >= 3) || 
                         (geometryType === "LineString" && points.length >= 2)) && (
          <div
            style={{
              padding: "8px 16px",
              background: "#f0f9f0",
              color: "#8A33A6",
              borderRadius: "6px",
              fontWeight: "bold",
              fontSize: "14px",
            }}
          >
            ✓ {geometryType === "LineString" ? "Parcours défini" : "Zone définie"} ({points.length} points)
          </div>
        )}
      </div>
    </div>
  );
}
