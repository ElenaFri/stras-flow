/**
 * Convertit un angle en degrés vers des radians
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
 * Calcule la distance en mètres entre deux points géographiques (formule de Haversine)
 * @param point1 - Premier point [lon, lat]
 * @param point2 - Deuxième point [lon, lat]
 * @returns Distance en mètres
 */
function haversineDistance(point1: [number, number], point2: [number, number]): number {
  const [lon1, lat1] = point1;
  const [lon2, lat2] = point2;
  
  const R = 6371000; // Rayon de la Terre en mètres
  const φ1 = degreesToRadians(lat1);
  const φ2 = degreesToRadians(lat2);
  const Δφ = degreesToRadians(lat2 - lat1);
  const Δλ = degreesToRadians(lon2 - lon1);

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Calcule le bearing (azimut) entre deux points
 * @param point1 - Point de départ [lon, lat]
 * @param point2 - Point d'arrivée [lon, lat]
 * @returns Bearing en degrés (0° = nord, sens horaire)
 */
export function calculateBearing(point1: [number, number], point2: [number, number]): number {
  const [lon1, lat1] = point1;
  const [lon2, lat2] = point2;
  
  const φ1 = degreesToRadians(lat1);
  const φ2 = degreesToRadians(lat2);
  const Δλ = degreesToRadians(lon2 - lon1);

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) -
            Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  
  const θ = Math.atan2(y, x);
  return (radiansToDegrees(θ) + 360) % 360;
}

/**
 * Calcule un point de destination à partir d'un point de départ, une distance et un bearing
 * @param origin - Point de départ [lon, lat]
 * @param distanceMeters - Distance en mètres
 * @param bearingDegrees - Bearing en degrés (0° = nord, sens horaire)
 * @returns Point de destination [lon, lat]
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
    Math.sin(φ1) * Math.cos(δ) +
    Math.cos(φ1) * Math.sin(δ) * Math.cos(θ)
  );

  const λ2 = λ1 + Math.atan2(
    Math.sin(θ) * Math.sin(δ) * Math.cos(φ1),
    Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2)
  );

  return [radiansToDegrees(λ2), radiansToDegrees(φ2)];
}

/**
 * Pivote un point autour d'un point d'origine en préservant la distance réelle
 * @param point - Le point à pivoter [lon, lat]
 * @param origin - Le point d'origine de la rotation [lon, lat]
 * @param angleDegrees - L'angle de rotation en degrés (positif = sens horaire)
 * @returns Le nouveau point pivoté [lon, lat]
 */
export function rotatePoint(
  point: [number, number],
  origin: [number, number],
  angleDegrees: number
): [number, number] {
  // Calculer la distance réelle entre l'origine et le point
  const distance = haversineDistance(origin, point);
  
  // Calculer le bearing actuel
  const currentBearing = calculateBearing(origin, point);
  
  // Appliquer la rotation au bearing
  const newBearing = (currentBearing + angleDegrees) % 360;
  
  // Calculer le nouveau point avec la même distance mais le nouveau bearing
  return destinationPoint(origin, distance, newBearing);
}

/**
 * Génère une polyligne horizontale (vers l'est) à partir d'un point de départ
 * @param startPoint - Point de départ [lon, lat]
 * @param totalLengthMeters - Longueur totale en mètres
 * @param numSegments - Nombre de segments (équipements)
 * @returns Array de coordonnées [[lon, lat], ...] avec numSegments + 1 points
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
 * Pivote une polyligne entière autour de son premier point
 * @param coordinates - Les coordonnées de la polyligne [[lon, lat], ...]
 * @param angleDegrees - L'angle de rotation en degrés (positif = sens horaire)
 * @returns Les nouvelles coordonnées pivotées
 */
export function rotatePolyline(
  coordinates: [number, number][],
  angleDegrees: number
): [number, number][] {
  if (coordinates.length === 0) {
    return coordinates;
  }
  
  // Le premier point reste fixe (point de pivot)
  const origin = coordinates[0];
  
  return coordinates.map((point, index) => {
    // Le premier point ne bouge pas
    if (index === 0) {
      return point;
    }
    
    // Pivoter tous les autres points autour du premier
    return rotatePoint(point, origin, angleDegrees);
  });
}

/**
 * Calcule l'angle actuel d'une polyligne par rapport à l'horizontale
 * @param coordinates - Les coordonnées de la polyligne [[lon, lat], ...]
 * @returns L'angle en degrés (0° = horizontal vers l'est, positif = sens horaire)
 */
export function getPolylineAngle(coordinates: [number, number][]): number {
  if (coordinates.length < 2) {
    return 0;
  }
  
  const [lon1, lat1] = coordinates[0];
  const [lon2, lat2] = coordinates[1];
  
  const dx = lon2 - lon1;
  const dy = lat2 - lat1;
  
  // Calculer l'angle en radians, puis convertir en degrés
  const angleRad = Math.atan2(dy, dx);
  const angleDeg = -(angleRad * 180 / Math.PI);
  
  return angleDeg;
}
