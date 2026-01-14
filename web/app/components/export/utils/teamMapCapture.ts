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
    
    // Centrer la carte sur les POIs
    const bounds = L.latLngBounds(pois.map((poi) => [poi.lat, poi.lon]));
    mapInstance.fitBounds(bounds, { padding: [50, 50] });
    
    // Créer les lignes avec flèches reliant les points dans l'ordre
    if (pois.length > 1) {
      for (let i = 0; i < pois.length - 1; i++) {
        const start = [pois[i].lat, pois[i].lon] as [number, number];
        const end = [pois[i + 1].lat, pois[i + 1].lon] as [number, number];
        
        // Ligne entre les deux points
        L.polyline([start, end], {
          color: '#8A33A6',
          weight: 2,
          opacity: 0.7,
          dashArray: '5, 5',
        }).addTo(mapInstance);
        
        // Calculer le point pour la flèche (95% du trajet, tout au bout)
        const arrowLat = start[0] + (end[0] - start[0]) * 0.95;
        const arrowLon = start[1] + (end[1] - start[1]) * 0.95;
        
        // Calculer l'angle de rotation
        const angle = Math.atan2(end[1] - start[1], end[0] - start[0]) * 180 / Math.PI;
        
        // Ajouter un marqueur de flèche tout au bout, plus grande
        const arrowIcon = L.divIcon({
          className: 'arrow-marker',
          html: `<div style="
            width: 0;
            height: 0;
            border-left: 10px solid transparent;
            border-right: 10px solid transparent;
            border-bottom: 16px solid #8A33A6;
            transform: rotate(${angle + 90}deg);
          "></div>`,
          iconSize: [20, 16],
          iconAnchor: [10, 8],
        });
        
        L.marker([arrowLat, arrowLon], { icon: arrowIcon }).addTo(mapInstance);
      }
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
      
      // Timeout de secours après 3 secondes
      setTimeout(() => resolve(), 3000);
    });

    // Attendre un peu plus pour que les markers se rendent correctement
    await new Promise((resolve) => setTimeout(resolve, 300));

    // Capture d'écran de la carte cachée
    const mapContainer = mapInstance._container;
    
    if (!mapContainer) {
      throw new Error("Conteneur de carte non trouvé");
    }

    const dataUrl = await domToPng(mapContainer, {
      backgroundColor: "#ffffff",
      scale: 2, // Augmenter la qualité de l'image
      quality: 0.95, // Améliorer la qualité
      fetchRequestInit: {
        mode: 'cors', // Permettre les requêtes cross-origin
        credentials: 'omit',
      },
      style: {
        // S'assurer que les éléments sont visibles
        transform: 'scale(1)',
        transformOrigin: 'top left',
      },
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
