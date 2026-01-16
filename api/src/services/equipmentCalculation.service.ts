import { EquipmentCalculationInput } from "../schemas/equipmentCalculation.schema";

/**
 * Extrait la longueur numérique d'une taille d'équipement
 * Exemples: "2m" -> 2, "9.35m" -> 9.35, "0.6x0.6x1m" -> 1
 */
function parseEquipmentSize(size: string): number {
  // Pour les dimensions 3D (ex: "0.6x0.6x1m"), prendre la dernière valeur (longueur)
  if (size.includes("x")) {
    const parts = size.split("x");
    const lastPart = parts[parts.length - 1];
    return parseFloat(lastPart.replace("m", ""));
  }
  
  // Pour les dimensions simples (ex: "2m", "9.35m")
  return parseFloat(size.replace("m", ""));
}

/**
 * Calcule la distance entre deux points géographiques (lat, lon) en mètres
 * Utilise la formule de Haversine
 */
function calculateDistance(
  lon1: number,
  lat1: number,
  lon2: number,
  lat2: number
): number {
  const R = 6371000; // Rayon de la Terre en mètres
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Calcule la longueur totale d'une polyligne (somme de tous les segments)
 */
function calculatePolylineLength(coordinates: [number, number][]): number {
  let totalLength = 0;
  
  for (let i = 0; i < coordinates.length - 1; i++) {
    const [lon1, lat1] = coordinates[i];
    const [lon2, lat2] = coordinates[i + 1];
    totalLength += calculateDistance(lon1, lat1, lon2, lat2);
  }
  
  return totalLength;
}

/**
 * Calcule le nombre d'équipements nécessaires pour couvrir une polyligne
 */
export function calculateEquipmentCount(data: EquipmentCalculationInput): {
  totalLength: number;
  equipmentSizeMeters: number;
  numberOfSegments: number;
  longitudinalCount: number;
  lateralCount: number;
  totalCount: number;
  width?: number;
} {
  const { geometry, equipmentSize, width } = data;
  
  // Calculer la longueur totale de la polyligne
  const totalLength = calculatePolylineLength(geometry.coordinates);
  
  // Extraire la taille de l'équipement en mètres
  const equipmentSizeMeters = parseEquipmentSize(equipmentSize);
  
  // Calculer le nombre d'équipements nécessaires sur la longueur
  const longitudinalCount = Math.ceil(totalLength / equipmentSizeMeters);
  
  // Calculer le nombre de segments de la polyligne
  const numberOfSegments = geometry.coordinates.length - 1;
  
  // Si une largeur est spécifiée, calculer les équipements latéraux
  let lateralCount = 0;
  if (width && width > 0) {
    // Nombre d'équipements nécessaires pour couvrir la largeur (2 côtés)
    const equipmentsPerWidth = Math.ceil(width / equipmentSizeMeters);
    // Multiplier par 2 (les deux côtés) et par le nombre de segments
    lateralCount = 2 * equipmentsPerWidth * numberOfSegments;
  }
  
  const totalCount = longitudinalCount + lateralCount;
  
  return {
    totalLength: Math.round(totalLength * 100) / 100, // Arrondi à 2 décimales
    equipmentSizeMeters,
    numberOfSegments,
    longitudinalCount,
    lateralCount,
    totalCount,
    width,
  };
}
