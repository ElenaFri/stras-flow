/**
 * Vérifie si un point est à l'intérieur d'un polygone en utilisant l'algorithme du ray-casting
 */
export function isPointInPolygon(
    point: [number, number],
    polygon: [number, number][]
): boolean {
    const [x, y] = point;
    let inside = false;

    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const [xi, yi] = polygon[i];
        const [xj, yj] = polygon[j];

        const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
    }

    return inside;
}

/**
 * Vérifie si un point est à l'intérieur d'au moins une des géométries fournies
 */
export function isPointInGeometries(
    point: [number, number],
    geometries: any[]
): boolean {
    if (!geometries || geometries.length === 0) {
        return false;
    }

    return geometries.some(geom => {
        // Le schéma Prisma utilise `coordinates` directement (pas data)
        const geoJSON = geom?.coordinates || geom;
        
        if (geoJSON?.type === 'Polygon' && geoJSON?.coordinates?.[0]) {
            return isPointInPolygon(point, geoJSON.coordinates[0]);
        }
        return false;
    });
}
