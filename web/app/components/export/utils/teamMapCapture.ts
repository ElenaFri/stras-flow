import { domToPng } from "modern-screenshot";

interface TeamPOI {
  id: number;
  lat: number;
  lon: number;
  name?: string;
  quantity?: number;
}

/**
 * Capture la carte avec les équipements de l'équipe affichés dans des rectangles violets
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
    
    // Créer les polylines reliant les équipements dans l'ordre chronologique
    const polylines: any[] = [];
    if (pois.length > 1) {
      const allPoints = pois.map((poi) => [poi.lat, poi.lon] as [number, number]);
      
      // Une seule polyline reliant tous les points dans l'ordre
      const polyline = L.polyline(allPoints, {
        color: '#8A33A6',
        weight: 3,
        opacity: 0.6,
        smoothFactor: 1,
      }).addTo(mapInstance);
      polylines.push(polyline);
    }
    
    // Créer les markers avec numéro sur rond violet
    const markers: any[] = [];
    pois.forEach((poi, index) => {
      const equipmentNumber = index + 1;
      
      const icon = L.divIcon({
        className: 'equipment-marker-number',
        html: `<div style="
          background-color: #8A33A6;
          color: white;
          width: 28px;
          height: 28px;
          border-radius: 50%;
          border: 2px solid white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: bold;
          box-shadow: 0 2px 5px rgba(0,0,0,0.3);
        ">${equipmentNumber}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      
      const marker = L.marker([poi.lat, poi.lon], { icon }).addTo(mapInstance);
      markers.push(marker);
    });
    
    // Calculer les bounds pour inclure tous les équipements avec leurs markers
    const bounds = L.latLngBounds(pois.map((poi) => [poi.lat, poi.lon]));
    
    // Ajuster la vue avec un padding généreux pour éviter que les markers soient coupés
    mapInstance.fitBounds(bounds, { 
      padding: [100, 100],
      maxZoom: 17,
      animate: false,
    });
    
    // Forcer un invalidateSize pour recalculer les dimensions
    mapInstance.invalidateSize();

    // Attendre que les tuiles de la carte se chargent complètement
    await new Promise<void>((resolve) => {
      let tilesLoaded = false;
      let tilesLoading = 0;
      
      const tileLayer = mapInstance._layers;
      for (const layerId in tileLayer) {
        const layer = tileLayer[layerId];
        if (layer._url) { // C'est une couche de tuiles
          layer.on('load', () => {
            tilesLoaded = true;
          });
          layer.on('tileloadstart', () => {
            tilesLoading++;
          });
          layer.on('tileload', () => {
            tilesLoading--;
            if (tilesLoading === 0 && tilesLoaded) {
              setTimeout(() => resolve(), 200); // Petit délai supplémentaire pour le rendu
            }
          });
        }
      }
      
      // Timeout de secours après 2 secondes
      setTimeout(() => resolve(), 2000);
    });

    // Attendre que le rendu soit stable
    await new Promise((resolve) => setTimeout(resolve, 300));

    // Capture d'écran de la carte cachée
    const mapContainer = mapInstance._container;
    
    if (!mapContainer) {
      throw new Error("Conteneur de carte non trouvé");
    }

    const dataUrl = await domToPng(mapContainer, {
      backgroundColor: "#ffffff",
      scale: 2,
      quality: 0.95,
      width: mapContainer.offsetWidth,
      height: mapContainer.offsetHeight,
      fetchRequestInit: {
        mode: 'cors',
        credentials: 'omit',
      },
      style: {
        transform: 'scale(1)',
        transformOrigin: 'top left',
        overflow: 'visible',
      },
    });

    // Nettoyer les markers et polylines créés
    markers.forEach(marker => mapInstance.removeLayer(marker));
    polylines.forEach(polyline => mapInstance.removeLayer(polyline));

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
