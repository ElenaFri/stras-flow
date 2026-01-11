/**
 * Service pour générer automatiquement les géométries d'équipements
 */

/**
 * Convertit des degrés en radians
 */
function degreesToRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Convertit des radians en degrés
 */
function radiansToDegrees(radians: number): number {
  return radians * (180 / Math.PI);
}

/**
 * Calcule un point de destination à partir d'un point de départ, une distance et un bearing
 */
function destinationPoint(
  origin: [number, number],
  distanceMeters: number,
  bearingDegrees: number
): [number, number] {
  const [lon1, lat1] = origin;
  const R = 6371000; // Rayon de la Terre en mètres
  const δ = distanceMeters / R;
  const θ = degreesToRadians(bearingDegrees);
  const φ1 = degreesToRadians(lat1);
  const λ1 = degreesToRadians(lon1);

  const φ2 = Math.asin(
    Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ)
  );

  const λ2 =
    λ1 +
    Math.atan2(
      Math.sin(θ) * Math.sin(δ) * Math.cos(φ1),
      Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2)
    );

  return [radiansToDegrees(λ2), radiansToDegrees(φ2)];
}

/**
 * Génère une polyligne horizontale (vers l'est)
 */
export function generateHorizontalPolyline(
  startPoint: [number, number],
  totalLengthMeters: number,
  numSegments: number
): [number, number][] {
  const coords: [number, number][] = [startPoint];

  // Bearing de 90° = plein est
  const bearing = 90;

  // Créer numSegments + 1 points (début + fin de chaque équipement)
  const segmentLength = totalLengthMeters / numSegments;

  for (let i = 1; i <= numSegments; i++) {
    const distance = segmentLength * i;
    const point = destinationPoint(startPoint, distance, bearing);
    coords.push(point);
  }

  return coords;
}

/**
 * Génère une géométrie LineString pour un équipement
 */
export function generateEquipmentGeometry(
  lon: number,
  lat: number,
  elements: number,
  elementLength: number
): any {
  const totalLengthMeters = elements * elementLength;
  const coordinates = generateHorizontalPolyline(
    [lon, lat],
    totalLengthMeters,
    elements
  );

  return {
    type: "LineString",
    coordinates,
  };
}
