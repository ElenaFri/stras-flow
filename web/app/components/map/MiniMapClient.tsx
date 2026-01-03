import { useEffect, useRef, useState } from "react";

export interface MiniMapClientProps {
  eventGeometry?: any;
  eventName?: string;
  pois?: any[];
}

export function MiniMapClient({ eventGeometry, eventName, pois }: MiniMapClientProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);

  useEffect(() => {
    if (!mapRef.current || map) return;

    const initMap = async () => {
      const L = (await import("leaflet")).default;

      const newMap = L.map(mapRef.current!, {
        center: [48.5734, 7.7521],
        zoom: 13,
        zoomControl: false,
        dragging: false,
        touchZoom: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        boxZoom: false,
        keyboard: false,
      });

      L.tileLayer("/tiles/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(newMap);

      setMap(newMap);
    };

    initMap();

    return () => {
      if (map) {
        map.remove();
      }
    };
  }, []);

  useEffect(() => {
    if (!map || !eventGeometry) return;

    const drawGeometry = async () => {
      const L = (await import("leaflet")).default;

      // Nettoyer les couches précédentes
      map.eachLayer((layer: any) => {
        if (layer instanceof L.Polygon || layer instanceof L.Polyline) {
          map.removeLayer(layer);
        }
      });

      try {
        const geom = typeof eventGeometry === "string" 
          ? JSON.parse(eventGeometry) 
          : eventGeometry;

        if (geom.type === "Polygon" && geom.coordinates?.[0]) {
          const coords = geom.coordinates[0].map((c: number[]) => [c[1], c[0]]);
          
          const polygon = L.polygon(coords, {
            color: "#8A33A6",
            fillColor: "#8A33A6",
            fillOpacity: 0.3,
            weight: 3,
          }).addTo(map);

          // Centrer la carte sur le polygone
          map.fitBounds(polygon.getBounds(), { padding: [20, 20] });

          if (eventName) {
            polygon.bindPopup(eventName);
          }
        } else if (geom.type === "LineString" && geom.coordinates) {
          const coords = geom.coordinates.map((c: number[]) => [c[1], c[0]]);
          
          const polyline = L.polyline(coords, {
            color: "#8A33A6",
            weight: 4,
          }).addTo(map);

          // Centrer la carte sur la ligne
          map.fitBounds(polyline.getBounds(), { padding: [20, 20] });

          if (eventName) {
            polyline.bindPopup(eventName);
          }
        }
      } catch (err) {
        console.error("Error drawing geometry:", err);
      }
    };

    drawGeometry();
  }, [map, eventGeometry, eventName]);

  // Afficher les POI si fournis
  useEffect(() => {
    if (!map || !pois || pois.length === 0) return;

    const drawPois = async () => {
      const L = (await import("leaflet")).default;

      // Nettoyer les marqueurs précédents
      map.eachLayer((layer: any) => {
        if (layer instanceof L.Marker) {
          map.removeLayer(layer);
        }
      });

      // Créer une icône personnalisée pour les POI
      const poiIcon = L.divIcon({
        html: `<div style="
          background-color: #FF6B6B;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        "></div>`,
        className: '',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      // Ajouter un marqueur pour chaque POI
      pois.forEach((poi: any) => {
        if (poi.lat && poi.lon) {
          const marker = L.marker([poi.lat, poi.lon], { icon: poiIcon }).addTo(map);
          
          if (poi.name) {
            marker.bindPopup(`<strong>${poi.name}</strong>${poi.comment ? `<br/>${poi.comment}` : ''}`);
          }
        }
      });
    };

    drawPois();
  }, [map, pois]);

  return (
    <div
      ref={mapRef}
      style={{
        width: "100%",
        height: "100%",
        borderRadius: "8px",
      }}
    />
  );
}
