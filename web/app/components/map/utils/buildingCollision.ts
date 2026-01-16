/**
 * Utilitaires pour détecter les collisions avec les bâtiments
 */

/**
 * Vérifie si un segment de ligne intersecte un polygone (bâtiment)
 */
function lineIntersectsPolygon(
  line: [number, number][],
  polygon: [number, number][][]
): boolean {
  // Pour chaque anneau du polygone (extérieur + trous éventuels)
  for (const ring of polygon) {
    // Vérifier si la ligne intersecte les arêtes du polygone
    for (let i = 0; i < ring.length - 1; i++) {
      const p1 = ring[i];
      const p2 = ring[i + 1];

      for (let j = 0; j < line.length - 1; j++) {
        const l1 = line[j];
        const l2 = line[j + 1];

        if (segmentsIntersect(l1, l2, p1, p2)) {
          return true;
        }
      }
    }

    // Vérifier si un point de la ligne est à l'intérieur du polygone
    for (const point of line) {
      if (pointInPolygon(point, ring)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Vérifie si deux segments se croisent
 */
function segmentsIntersect(
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  p4: [number, number]
): boolean {
  const d1 = direction(p3, p4, p1);
  const d2 = direction(p3, p4, p2);
  const d3 = direction(p1, p2, p3);
  const d4 = direction(p1, p2, p4);

  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
      ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return true;
  }

  // Vérifier si les segments sont colinéaires et se chevauchent
  if (d1 === 0 && onSegment(p3, p1, p4)) return true;
  if (d2 === 0 && onSegment(p3, p2, p4)) return true;
  if (d3 === 0 && onSegment(p1, p3, p2)) return true;
  if (d4 === 0 && onSegment(p1, p4, p2)) return true;

  return false;
}

/**
 * Calcule la direction du tournant (produit vectoriel)
 */
function direction(
  pi: [number, number],
  pj: [number, number],
  pk: [number, number]
): number {
  return (pk[0] - pi[0]) * (pj[1] - pi[1]) - (pj[0] - pi[0]) * (pk[1] - pi[1]);
}

/**
 * Vérifie si un point est sur un segment
 */
function onSegment(
  pi: [number, number],
  pj: [number, number],
  pk: [number, number]
): boolean {
  return (
    Math.min(pi[0], pk[0]) <= pj[0] &&
    pj[0] <= Math.max(pi[0], pk[0]) &&
    Math.min(pi[1], pk[1]) <= pj[1] &&
    pj[1] <= Math.max(pi[1], pk[1])
  );
}

/**
 * Vérifie si un point est à l'intérieur d'un polygone (algorithme ray casting)
 */
function pointInPolygon(point: [number, number], polygon: [number, number][]): boolean {
  let inside = false;
  const x = point[0];
  const y = point[1];

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;

    if (intersect) inside = !inside;
  }

  return inside;
}

/**
 * Vérifie si une polyligne traverse des bâtiments dans les données OSM
 */
export async function checkBuildingCollision(
  lineCoordinates: [number, number][],
  osmFeatures: any
): Promise<{ hasCollision: boolean; buildingNames: string[] }> {
  if (!osmFeatures || !osmFeatures.features) {
    return { hasCollision: false, buildingNames: [] };
  }

  const collidingBuildings: string[] = [];

  // Parcourir toutes les features OSM
  for (const feature of osmFeatures.features) {
    // Vérifier si c'est un bâtiment
    const isBuilding =
      feature.properties?.building ||
      feature.properties?.tags?.building;

    if (!isBuilding) continue;

    // Obtenir la géométrie
    let geometry = feature.geometry;
    if (!geometry && feature.properties?.geometry) {
      geometry = feature.properties.geometry;
    }

    if (!geometry) continue;

    // Convertir la géométrie en polygone
    let polygons: [number, number][][] = [];

    if (geometry.type === "Polygon") {
      polygons = [geometry.coordinates[0].map((coord: any) => 
        Array.isArray(coord) ? [coord[0], coord[1]] as [number, number] : coord
      )];
    } else if (geometry.type === "MultiPolygon") {
      polygons = geometry.coordinates.map((poly: any) =>
        poly[0].map((coord: any) => 
          Array.isArray(coord) ? [coord[0], coord[1]] as [number, number] : coord
        )
      );
    } else if (geometry.type === "Way" && feature.properties?.nodes) {
      // Géométrie OSM format natif
      const nodes = feature.properties.nodes;
      if (nodes && nodes.length > 0) {
        polygons = [[nodes.map((node: any) => [node.lon, node.lat] as [number, number])]];
      }
    }

    // Vérifier les collisions
    for (const polygon of polygons) {
      if (lineIntersectsPolygon(lineCoordinates, [polygon])) {
        const name =
          feature.properties?.name ||
          feature.properties?.tags?.name ||
          "Bâtiment sans nom";
        collidingBuildings.push(name);
        break;
      }
    }
  }

  return {
    hasCollision: collidingBuildings.length > 0,
    buildingNames: collidingBuildings,
  };
}
