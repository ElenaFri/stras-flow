import { useEffect, useRef, useState } from "react";

export interface MiniMapClientProps {
  eventGeometries?: any[];
  eventName?: string;
  pois?: any[];
}

export function MiniMapClient({ eventGeometries, eventName, pois }: MiniMapClientProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);

  useEffect(() => {
    if (!mapRef.current || map) return;

    const initMap = async () => {
      // Charger le CSS Leaflet en local
      await import("leaflet/dist/leaflet.css");
      
      const L = (await import("leaflet")).default;

      const newMap = L.map(mapRef.current!, {
        center: [48.5734, 7.7521],
        zoom: 15,
        minZoom: 15,
        zoomControl: true,
        dragging: true,
        touchZoom: true,
        scrollWheelZoom: true,
        doubleClickZoom: true,
        boxZoom: true,
        keyboard: true,
      });

      L.tileLayer("/tiles/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        minZoom: 15,
        maxZoom: 20,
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
    if (!map || !eventGeometries || eventGeometries.length === 0) return;

    const drawGeometries = async () => {
      const L = (await import("leaflet")).default;

      // Nettoyer les couches précédentes (polygones et polylines)
      map.eachLayer((layer: any) => {
        if (layer instanceof L.Polygon || layer instanceof L.Polyline) {
          map.removeLayer(layer);
        }
      });

      const allBounds: any[] = [];

      for (const geometry of eventGeometries) {
        try {
          // Récupérer les coordonnées depuis le champ coordinates (JSON Prisma)
          const coords = geometry.coordinates;
          
          if (!coords) continue;

          const geom = typeof coords === "string" ? JSON.parse(coords) : coords;

          if (geom.type === "Polygon" && geom.coordinates?.[0]) {
            const latLngs = geom.coordinates[0].map((c: number[]) => [c[1], c[0]]);
            
            const polygon = L.polygon(latLngs, {
              color: geometry.color || "#8A33A6",
              fillColor: geometry.color || "#8A33A6",
              fillOpacity: 0.3,
              weight: 3,
            }).addTo(map);

            allBounds.push(polygon.getBounds());

            if (geometry.name) {
              polygon.bindPopup(geometry.name);
            }
          } else if (geom.type === "LineString" && geom.coordinates) {
            const latLngs = geom.coordinates.map((c: number[]) => [c[1], c[0]]);
            
            const polyline = L.polyline(latLngs, {
              color: geometry.color || "#8A33A6",
              weight: 4,
            }).addTo(map);

            allBounds.push(polyline.getBounds());

            if (geometry.name) {
              polyline.bindPopup(geometry.name);
            }
          }
        } catch (err) {
          console.error("Error drawing geometry:", geometry, err);
        }
      }

      // Centrer la carte sur toutes les géométries
      if (allBounds.length > 0) {
        const group = L.featureGroup(allBounds.map((b: any) => L.rectangle(b)));
        map.fitBounds(group.getBounds(), { padding: [20, 20], minZoom: 15 });
      }
    };

    drawGeometries();
  }, [map, eventGeometries, eventName]);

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
