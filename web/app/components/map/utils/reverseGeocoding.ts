/**
 * Trouve l'adresse la plus proche à partir des coordonnées en utilisant les données OSM locales
 */

interface OSMFeature {
    geometry: {
        type: string;
        coordinates: any;
    };
    properties: {
        tags?: {
            name?: string;
            highway?: string;
            'addr:street'?: string;
            'addr:housenumber'?: string;
            'addr:city'?: string;
        };
        name?: string;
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
        const tags = feature.properties?.tags || {};
        const name = feature.properties?.name || tags.name;

        // Chercher d'abord les numéros de maison (même sans addr:street)
        const houseNumber = tags['addr:housenumber'] || tags.housenumber;
        if (houseNumber && feature.geometry.type === 'Point') {
            const [pLon, pLat] = feature.geometry.coordinates;
            const distance = calculateDistance(lat, lon, pLat, pLon);

            if (distance < minHouseDistance && distance < 50) {
                minHouseDistance = distance;
                nearestHouseNumber = houseNumber;
                // Garder le nom de rue si présent
                if (tags['addr:street']) {
                    nearestStreet = tags['addr:street'];
                }
            }
        }

        // Ne chercher que les rues nommées si pas de numéro trouvé
        if (!name || !tags.highway) continue;

        // Ignorer les autoroutes et voies principales
        if (['motorway', 'motorway_link', 'trunk', 'trunk_link'].includes(tags.highway)) continue;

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
