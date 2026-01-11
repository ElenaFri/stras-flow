// Utilitaires pour initialiser la carte Leaflet

/**
 * Initialiser la carte Leaflet avec les tuiles locales
 */
export async function initializeMap(mapElementId: string = "map") {
  const L = await import("leaflet");
  await import("leaflet/dist/leaflet.css");

  // Créer la carte centrée sur Strasbourg avec limites de zoom
  const bounds = L.latLngBounds(
    L.latLng(48.4, 7.5), // Sud-Ouest (élargi pour inclure Blaesheim et environs)
    L.latLng(48.7, 7.9), // Nord-Est
  );

  const mapInstance = L.map(mapElementId, {
    zoomControl: false,
    maxBounds: bounds,
    maxBoundsViscosity: 1.0,
  }).setView([48.5734, 7.7521], 15); // Position initiale : Strasbourg

  // Ajouter le contrôle de zoom en bas à gauche
  L.control.zoom({ position: 'bottomleft' }).addTo(mapInstance);

  // Utiliser tuiles locales minimalistes
  L.tileLayer("/tiles/{z}/{x}/{y}.png", {
    maxZoom: 20,
    minZoom: 15,
    attribution: "© OpenStreetMap contributors © CARTO",
    updateWhenIdle: false,
    updateWhenZooming: false,
    keepBuffer: 2,
  }).addTo(mapInstance);

  return mapInstance;
}
