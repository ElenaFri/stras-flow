import { domToPng } from "modern-screenshot";

interface TeamPOI {
  id: number;
  lat: number;
  lon: number;
}

/**
 * Capture la carte avec les POIs de l'équipe numérotés
 * Retourne l'URL de l'image capturée
 */
export async function captureTeamMap(
  pois: TeamPOI[],
  mapInstance?: any,
): Promise<string> {
  if (!mapInstance || pois.length === 0) {
    throw new Error("Carte ou POIs manquants pour la capture");
  }

  try {
    const L = await import("leaflet");
    
    // Centrer la carte sur les POIs
    const bounds = L.latLngBounds(pois.map((poi) => [poi.lat, poi.lon]));
    mapInstance.fitBounds(bounds, { padding: [50, 50] });
    
    // Créer les markers numérotés sur la carte cachée
    const markers: any[] = [];
    pois.forEach((poi, index) => {
      const icon = L.divIcon({
        className: 'numbered-poi-marker',
        html: `<div style="
          display: flex;
          align-items: center;
          justify-content: center;
          width: 30px;
          height: 30px;
          font-size: 16px;
          font-weight: bold;
          color: #fff;
          background-color: #2196F3;
          border-radius: 50%;
          border: 3px solid #fff;
          box-shadow: 0 2px 6px rgba(0,0,0,0.3);
        ">${index + 1}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });
      
      const marker = L.marker([poi.lat, poi.lon], { icon }).addTo(mapInstance);
      markers.push(marker);
    });
    
    // Attendre que les tuiles se chargent (utilise les événements Leaflet)
    await new Promise<void>((resolve) => {
      let loaded = false;
      const tileLayer = mapInstance._layers[Object.keys(mapInstance._layers)[0]];
      
      const checkLoaded = () => {
        if (!loaded) {
          loaded = true;
          resolve();
        }
      };
      
      // Écouter l'événement de chargement des tuiles
      if (tileLayer && tileLayer.on) {
        tileLayer.on('load', checkLoaded);
      }
      
      // Fallback au cas où les tuiles sont déjà chargées
      setTimeout(checkLoaded, 200);
    });

    // Capture d'écran de la carte cachée
    const mapContainer = mapInstance._container;
    
    if (!mapContainer) {
      throw new Error("Conteneur de carte non trouvé");
    }

    const dataUrl = await domToPng(mapContainer, {
      backgroundColor: "#ffffff",
      scale: 1,
      quality: 0.8,
    });

    // Nettoyer les markers créés
    markers.forEach(marker => mapInstance.removeLayer(marker));

    return dataUrl;
  } catch (error) {
    console.error("Erreur lors de la capture de carte:", error);
    throw error;
  }
}

/**
 * Restaure l'affichage normal de la carte après capture
 * (Non nécessaire avec la nouvelle implémentation, mais gardée pour compatibilité)
 */
export function restoreMapDisplay(): void {
  // Plus nécessaire car on crée/détruit les markers sur la carte cachée
}
