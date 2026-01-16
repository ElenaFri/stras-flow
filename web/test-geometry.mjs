function isPointInPolygon(point, polygon) {
  const [x, y] = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }

  return inside;
}

// Test points
const polygon = [[0, 0], [10, 0], [10, 10], [0, 10]];
console.log('[5,0]:', isPointInPolygon([5, 0], polygon));
console.log('[10,5]:', isPointInPolygon([10, 5], polygon));
console.log('[5,10]:', isPointInPolygon([5, 10], polygon));
console.log('[0,5]:', isPointInPolygon([0, 5], polygon));

// Test directGeometry
function isPointInGeometries(point, geometries) {
  if (!geometries || geometries.length === 0) {
    return false;
  }

  return geometries.some((geom) => {
    const geoJSON = geom?.coordinates || geom;
    console.log('geoJSON:', geoJSON);
    if (geoJSON?.type === "Polygon" && geoJSON?.coordinates?.[0]) {
      return isPointInPolygon(point, geoJSON.coordinates[0]);
    }
    return false;
  });
}

const directGeometry = {
  type: "Polygon",
  coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10]]]
};
console.log('directGeometry:', isPointInGeometries([5, 5], [directGeometry]));
