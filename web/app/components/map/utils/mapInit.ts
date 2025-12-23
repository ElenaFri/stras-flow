// Utilitaires pour initialiser la carte Leaflet

/**
 * Initialiser la carte Leaflet avec les tuiles locales
 */
export async function initializeMap(mapElementId: string = "map") {
  const L = await import("leaflet");
  await import("leaflet/dist/leaflet.css");

  // Créer la carte centrée sur Strasbourg avec limites de zoom
  const bounds = L.latLngBounds(
    L.latLng(48.5, 7.65), // Sud-Ouest
    L.latLng(48.65, 7.85), // Nord-Est
  );

  const mapInstance = L.map(mapElementId, {
    zoomControl: false,
    maxBounds: bounds,
    maxBoundsViscosity: 1.0,
    preferCanvas: true, // Forcer Canvas au lieu de SVG
  }).setView([48.5734, 7.7521], 15); // Position initiale : Strasbourg

  // Utiliser tuiles locales minimalistes
  L.tileLayer("/tiles/{z}/{x}/{y}.png", {
    maxZoom: 19,
    minZoom: 14,
    attribution: "© OpenStreetMap contributors © CARTO",
    updateWhenIdle: false,
    updateWhenZooming: false,
    keepBuffer: 2,
  }).addTo(mapInstance);

  return mapInstance;
}
