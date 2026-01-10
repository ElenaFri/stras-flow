import { domToPng } from "modern-screenshot";
import {
  hideEquipmentMarkers,
  showEquipmentMarkers,
  hideStreetLabels,
  showStreetLabels,
  numberPOIMarkers,
  resetPOIMarkers,
} from "./markerUtils";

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
  // Masquer les équipements et les labels de rues
  hideEquipmentMarkers();
  hideStreetLabels();

  // Numéroter les POIs de l'équipe
  const poiIds = pois.map((poi) => poi.id);
  numberPOIMarkers(poiIds);

  // Si une instance de carte est fournie, centrer sur les POIs
  if (mapInstance && pois.length > 0) {
    try {
      const L = await import("leaflet");
      const bounds = L.latLngBounds(pois.map((poi) => [poi.lat, poi.lon]));
      mapInstance.fitBounds(bounds, { padding: [50, 50] });
      
      // Attendre que la carte se repositionne
      await new Promise((resolve) => setTimeout(resolve, 300));
    } catch (error) {
      console.warn("Impossible de recentrer la carte:", error);
    }
  }

  // Attendre le rendu
  await new Promise((resolve) => setTimeout(resolve, 100));

  // Capture d'écran de la carte
  const mapContainer = document.querySelector(
    ".leaflet-container",
  ) as HTMLElement;
  
  if (!mapContainer) {
    throw new Error("Carte non trouvée");
  }

  const dataUrl = await domToPng(mapContainer, {
    backgroundColor: "#ffffff",
    scale: 0.75,
    quality: 0.65,
  });

  return dataUrl;
}

/**
 * Restaure l'affichage normal de la carte après capture
 */
export function restoreMapDisplay(): void {
  showEquipmentMarkers();
  showStreetLabels();
  resetPOIMarkers();
}
