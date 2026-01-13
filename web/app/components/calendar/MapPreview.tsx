// Composant pour afficher un aperçu de la carte centré sur un équipement au survol

import { useEffect, useRef, useState } from "react";

interface Equipment {
  id: number;
  lat: number;
  lon: number;
  type: {
    name: string;
  };
}

interface MapPreviewProps {
  equipment: Equipment | null;
}

export function MapPreview({ equipment }: MapPreviewProps) {
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [isClient, setIsClient] = useState(false);

  // S'assurer que le composant ne s'exécute que côté client
  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || !isClient) return;

    // Charger Leaflet dynamiquement côté client uniquement
    const initMap = async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");

      // Initialiser la carte au premier rendu
      if (!mapRef.current) {
        mapRef.current = L.map(mapContainerRef.current!, {
          center: [48.5734, 7.7521], // Strasbourg par défaut
          zoom: 17,
          zoomControl: false,
          attributionControl: false,
        });

        // Ajouter la couche de tuiles locales
        L.tileLayer("/tiles/{z}/{x}/{y}.png", {
          maxZoom: 17,
          minZoom: 10,
        }).addTo(mapRef.current);
      }
    };

    initMap();

    return () => {
      // Ne pas détruire la carte au cleanup pour éviter les re-rendus
    };
  }, [isClient]);

  useEffect(() => {
    if (!mapRef.current || !isClient) return;

    const updateMap = async () => {
      const L = (await import("leaflet")).default;

      if (equipment) {
        // Centrer la carte sur l'équipement au zoom 17
        mapRef.current.setView([equipment.lat, equipment.lon], 17);

        // Supprimer l'ancien marqueur s'il existe
        if (markerRef.current) {
          markerRef.current.remove();
        }

        // Créer un nouveau marqueur
        const icon = L.divIcon({
          className: "custom-equipment-marker",
          html: `<div style="
          background-color: #8A33A6;
          border: 2px solid white;
          border-radius: 50%;
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 12px;
          box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        "></div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        markerRef.current = L.marker([equipment.lat, equipment.lon], { icon })
          .addTo(mapRef.current)
          .bindPopup(`<strong>${equipment.type.name}</strong>`)
          .openPopup();
      } else {
        // Supprimer le marqueur quand il n'y a plus d'équipement survolé
        if (markerRef.current) {
          markerRef.current.remove();
          markerRef.current = null;
        }
        
        // Revenir à la vue par défaut
        mapRef.current.setView([48.5734, 7.7521], 13);
      }
    };

    updateMap();
  }, [equipment, isClient]);

  return (
    <div style={{ position: "relative", height: "100%", width: "100%" }}>
      <div
        ref={mapContainerRef}
        style={{
          height: "100%",
          width: "100%",
          borderRadius: "8px",
          overflow: "hidden",
        }}
      />
      {!equipment && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            backgroundColor: "rgba(255, 255, 255, 0.9)",
            padding: "1rem 2rem",
            borderRadius: "8px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            textAlign: "center",
            color: "#666",
            fontSize: "0.9rem",
            pointerEvents: "none",
          }}
        >
          Survolez un équipement pour voir sa localisation
        </div>
      )}
    </div>
  );
}

export default MapPreview;
