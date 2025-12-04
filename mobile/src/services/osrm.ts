import type { LatLng, Parcours } from "../types";

/**
 * Appelle l'API OSRM (Open Source Routing Machine) pour calculer une route
 * entre plusieurs points géographiques
 * 
 * API utilisée : http://router.project-osrm.org/
 * - Service de routage gratuit et open-source
 * - Retourne les chemins optimisés pour différents modes de transport
 * 
 * Paramètres de la requête :
 * - overview=full : Retourne le chemin complet (pas de simplification)
 * - geometries=geojson : Format de sortie des coordonnées
 * 
 * @param {LatLng[]} points - Tableau des points à relier (au minimum 2)
 * @returns {Promise<LatLng[]>} Tableau des coordonnées du chemin calculé
 * @throws Aucune erreur levée, retourne un tableau vide en cas d'erreur
 * 
 * @example
 * const startPoint = { latitude: 48.5, longitude: 7.7 };
 * const endPoint = { latitude: 48.6, longitude: 7.8 };
 * const route = await fetchRoute([startPoint, endPoint]);
 * // Retourne : [{ latitude: 48.5, longitude: 7.7 }, ..., { latitude: 48.6, longitude: 7.8 }]
 */
export async function fetchRoute(points: LatLng[]): Promise<LatLng[]> {
  // Validation : au minimum 2 points pour créer une route
  if (points.length < 2) return [];

  // Étape 1 : Construire la chaîne de coordonnées au format OSRM
  // Format attendu : "lon1,lat1;lon2,lat2;lon3,lat3"
  // NOTE: OSRM utilise le format (longitude, latitude), pas (latitude, longitude) !
  const coordString = points.map(p => `${p.longitude},${p.latitude}`).join(";");

  // Étape 2 : Construire l'URL complète de la requête
  const url = `http://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson`;

  // Étape 3 : Configurer un timeout de 10 secondes
  // (Au cas où le serveur ne répondrait pas à temps)
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    // Étape 4 : Effectuer la requête HTTP
    const res = await fetch(url, { signal: controller.signal });
    const json = await res.json();

    // Étape 5 : Extraire et convertir les coordonnées de la réponse
    if (json.routes && json.routes.length > 0) {
      // La réponse contient un array de coordonnées [longitude, latitude]
      const coords: number[][] = json.routes[0].geometry.coordinates;
      
      // Convertir au format de l'app : { latitude, longitude }
      return coords.map(c => ({ latitude: c[1], longitude: c[0] }));
    }
    
    // Aucune route trouvée
    return [];
  } catch (e) {
    // En cas d'erreur (timeout, réseau, JSON parsing, etc.)
    console.error("OSRM fetch error:", e);
    return [];
  } finally {
    // Nettoyer le timeout en tous les cas
    clearTimeout(timeout);
  }
}

export async function fetchRout2 (points: LatLng[]): Promise<Parcours>
{
  if (points.length < 2) return; // Il faut au moins 2 points pour faire une route

  try
  {
    const coordString = points
      .map((point) => `${point.longitude},${point.latitude}`)
      .join(";");

    const url = `http://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    const parcours: Parcours = await res.json();
    return parcours;
  } 
  catch (error) 
  {
    console.error("Erreur OSRM:", error);
  }
};
