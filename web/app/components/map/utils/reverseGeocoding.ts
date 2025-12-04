/**
 * Trouve l'adresse la plus proche à partir des coordonnées en utilisant les données OSM locales
 */

interface OSMFeature {
    geometry: {
        type: string;
        coordinates: any;
    };
    properties: {
        [key: string]: any; // Tous les tags OSM sont maintenant directement dans properties
        name?: string;
        highway?: string;
        'addr:street'?: string;
        'addr:housenumber'?: string;
        'contact:housenumber'?: string;
        'contact:street'?: string;
        'addr:city'?: string;
    };
}

/**
 * Calcule la distance entre deux points (formule de Haversine simplifiée)
 */
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371e3; // Rayon de la Terre en mètres
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
        Math.cos(φ1) * Math.cos(φ2) *
        Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}

/**
 * Trouve le point le plus proche sur une ligne
 */
function closestPointOnLine(lat: number, lon: number, lineCoords: [number, number][]): { lat: number, lon: number, distance: number } {
    let minDistance = Infinity;
    let closestLat = lat;
    let closestLon = lon;

    // Vérifier chaque segment de la ligne
    for (let i = 0; i < lineCoords.length - 1; i++) {
        const [lon1, lat1] = lineCoords[i];
        const [lon2, lat2] = lineCoords[i + 1];

        // Distance aux extrémités du segment
        const dist1 = calculateDistance(lat, lon, lat1, lon1);
        const dist2 = calculateDistance(lat, lon, lat2, lon2);

        if (dist1 < minDistance) {
            minDistance = dist1;
            closestLat = lat1;
            closestLon = lon1;
        }
        if (dist2 < minDistance) {
            minDistance = dist2;
            closestLat = lat2;
            closestLon = lon2;
        }
    }

    return { lat: closestLat, lon: closestLon, distance: minDistance };
}

/**
 * Trouve l'adresse la plus proche en fonction des coordonnées
 */
export function findNearestAddress(lat: number, lon: number, osmFeatures: OSMFeature[]): string | null {
    let nearestStreet: string | null = null;
    let nearestHouseNumber: string | null = null;
    let minStreetDistance = Infinity;
    let minHouseDistance = Infinity;

    for (const feature of osmFeatures) {
        const props = feature.properties || {};
        const name = props.name;

        // Chercher d'abord les numéros de maison
        const houseNumber = props['addr:housenumber'] || props['contact:housenumber'];
        
        if (houseNumber) {
            let distance = Infinity;
            
            // Calculer la distance selon le type de géométrie
            if (feature.geometry.type === 'Point') {
                const [pLon, pLat] = feature.geometry.coordinates;
                distance = calculateDistance(lat, lon, pLat, pLon);
            } else if (feature.geometry.type === 'Polygon') {
                // Pour un polygone, calculer la distance au centroid
                const coords = feature.geometry.coordinates[0] as [number, number][];
                const centroid = coords.reduce((acc, [lon, lat]) => {
                    acc.lon += lon;
                    acc.lat += lat;
                    return acc;
                }, { lon: 0, lat: 0 });
                centroid.lon /= coords.length;
                centroid.lat /= coords.length;
                distance = calculateDistance(lat, lon, centroid.lat, centroid.lon);
            } else if (feature.geometry.type === 'MultiPolygon') {
                // Pour un multipolygone, prendre le premier polygone
                const coords = feature.geometry.coordinates[0][0] as [number, number][];
                const centroid = coords.reduce((acc, [lon, lat]) => {
                    acc.lon += lon;
                    acc.lat += lat;
                    return acc;
                }, { lon: 0, lat: 0 });
                centroid.lon /= coords.length;
                centroid.lat /= coords.length;
                distance = calculateDistance(lat, lon, centroid.lat, centroid.lon);
            }

            if (distance < minHouseDistance && distance < 100) {
                minHouseDistance = distance;
                nearestHouseNumber = houseNumber;
                // Garder le nom de rue si présent
                const street = props['addr:street'] || props['contact:street'];
                if (street) {
                    nearestStreet = street;
                }
            }
        }

        // Ne chercher que les rues nommées
        const highway = props.highway;
        if (!name || !highway) continue;

        // Ignorer les autoroutes et voies principales
        if (['motorway', 'motorway_link', 'trunk', 'trunk_link'].includes(highway)) continue;

        let distance = Infinity;

        if (feature.geometry.type === 'LineString') {
            const coords = feature.geometry.coordinates as [number, number][];
            const closest = closestPointOnLine(lat, lon, coords);
            distance = closest.distance;
        } else if (feature.geometry.type === 'Point') {
            const [pLon, pLat] = feature.geometry.coordinates;
            distance = calculateDistance(lat, lon, pLat, pLon);
        }

        // Si c'est la rue la plus proche jusqu'à présent (et à moins de 100m)
        if (distance < minStreetDistance && distance < 100) {
            minStreetDistance = distance;
            if (!nearestHouseNumber) { // Ne remplacer que si pas de numéro trouvé
                nearestStreet = name;
            }
        }
    }

    if (nearestHouseNumber && nearestStreet) {
        return `${nearestHouseNumber} ${nearestStreet}`;
    }

    return nearestStreet;
}
