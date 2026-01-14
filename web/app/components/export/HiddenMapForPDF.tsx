import { useEffect, useRef, useState } from "react";

interface HiddenMapForPDFProps {
  onMapReady: (map: any) => void;
}

/**
 * Carte cachée utilisée uniquement pour capturer des images pour les PDFs
 * Se charge en arrière-plan sans être visible pour l'utilisateur
 */
export function HiddenMapForPDF({ onMapReady }: HiddenMapForPDFProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let mapInstance: any = null;

    async function initMap() {
      if (!mapContainerRef.current) return;

      try {
        const L = await import("leaflet");

        // Créer la carte avec le centre de Strasbourg par défaut
        mapInstance = L.map(mapContainerRef.current, {
          center: [48.5734, 7.7521], // Centre de Strasbourg
          zoom: 15,
          zoomControl: false,
          attributionControl: false,
          dragging: false,
          touchZoom: false,
          scrollWheelZoom: false,
          doubleClickZoom: false,
          boxZoom: false,
          keyboard: false,
        });

        // Ajouter la couche de tuiles OpenStreetMap
        const tileLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap",
          crossOrigin: "anonymous", // Permettre la capture cross-origin
        }).addTo(mapInstance);

        // Attendre que les tuiles initiales se chargent
        await new Promise<void>((resolve) => {
          let tilesLoaded = false;
          tileLayer.on('load', () => {
            tilesLoaded = true;
            setTimeout(() => resolve(), 200);
          });
          
          // Timeout de secours après 2 secondes
          setTimeout(() => {
            if (!tilesLoaded) {
              console.warn("Les tuiles de la carte cachée n'ont pas été chargées dans le délai imparti");
            }
            resolve();
          }, 2000);
        });

        console.log("Carte cachée initialisée et prête pour la capture");
        setIsLoaded(true);
        onMapReady(mapInstance);
      } catch (error) {
        console.error("Erreur lors de l'initialisation de la carte cachée:", error);
      }
    }

    initMap();

    return () => {
      if (mapInstance) {
        mapInstance.remove();
      }
    };
  }, [onMapReady]);

  return (
    <div
      style={{
        position: "fixed",
        left: "-9999px",
        top: "-9999px",
        width: "1200px",
        height: "800px",
        opacity: 0,
        pointerEvents: "none",
        zIndex: -1,
      }}
    >
      <div
        ref={mapContainerRef}
        id="hidden-map-for-pdf"
        className="leaflet-container"
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#f0f0f0",
        }}
      />
      {isLoaded && (
        <div
          style={{
            position: "absolute",
            top: "10px",
            left: "10px",
            fontSize: "10px",
            color: "#999",
          }}
        >
          Carte prête pour export
        </div>
      )}
    </div>
  );
}
