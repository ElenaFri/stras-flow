import { describe, it, expect } from "vitest";
import {
  rotatePoint,
  rotatePolyline,
  generateHorizontalPolyline,
} from "~/components/map/utils/geometryRotation";

// Fonction utilitaire pour calculer la distance Haversine
function haversineDistance(point1: [number, number], point2: [number, number]): number {
  const [lon1, lat1] = point1;
  const [lon2, lat2] = point2;
  
  const R = 6371000; // Rayon de la Terre en mètres
  const toRad = (deg: number) => deg * (Math.PI / 180);
  
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lon2 - lon1);

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

describe("geometryRotation", () => {
  const strasbourg: [number, number] = [7.7521, 48.5734];

  describe("generateHorizontalPolyline", () => {
    it("génère une polyligne horizontale avec la longueur exacte", () => {
      const totalLength = 150; // 150 mètres
      const numSegments = 3;
      
      const polyline = generateHorizontalPolyline(strasbourg, totalLength, numSegments);
      
      expect(polyline).toHaveLength(numSegments + 1); // 4 points pour 3 segments
      
      // Vérifier que le premier point est le point de départ
      expect(polyline[0]).toEqual(strasbourg);
      
      // Vérifier la distance totale
      const totalDistance = haversineDistance(polyline[0], polyline[polyline.length - 1]);
      expect(totalDistance).toBeCloseTo(totalLength, 0); // Précision à 1m près
    });

    it("génère des segments de longueur égale", () => {
      const totalLength = 150;
      const numSegments = 3;
      const segmentLength = totalLength / numSegments;
      
      const polyline = generateHorizontalPolyline(strasbourg, totalLength, numSegments);
      
      // Vérifier la longueur de chaque segment
      for (let i = 0; i < polyline.length - 1; i++) {
        const distance = haversineDistance(polyline[i], polyline[i + 1]);
        expect(distance).toBeCloseTo(segmentLength, 0);
      }
    });

    it("crée une ligne horizontale (vers l'est)", () => {
      const polyline = generateHorizontalPolyline(strasbourg, 100, 2);
      
      // Tous les points doivent avoir une latitude similaire (ligne horizontale)
      const latitudes = polyline.map(p => p[1]);
      const maxLatDiff = Math.max(...latitudes) - Math.min(...latitudes);
      expect(maxLatDiff).toBeLessThan(0.0001); // Très petite différence acceptable
      
      // Les longitudes doivent augmenter (vers l'est)
      for (let i = 0; i < polyline.length - 1; i++) {
        expect(polyline[i + 1][0]).toBeGreaterThan(polyline[i][0]);
      }
    });
  });

  describe("rotatePoint", () => {
    it("préserve la distance lors de la rotation", () => {
      const origin = strasbourg;
      const point: [number, number] = [7.7621, 48.5734]; // ~750m à l'est
      
      const originalDistance = haversineDistance(origin, point);
      
      // Rotation de 45 degrés
      const rotatedPoint = rotatePoint(point, origin, 45);
      const rotatedDistance = haversineDistance(origin, rotatedPoint);
      
      // La distance doit rester la même
      expect(rotatedDistance).toBeCloseTo(originalDistance, 0);
    });

    it("laisse l'origine inchangée", () => {
      const origin = strasbourg;
      
      const rotatedOrigin = rotatePoint(origin, origin, 90);
      
      expect(rotatedOrigin[0]).toBeCloseTo(origin[0], 6);
      expect(rotatedOrigin[1]).toBeCloseTo(origin[1], 6);
    });

    it("effectue une rotation de 90° correctement", () => {
      const origin = strasbourg;
      const point: [number, number] = [7.7621, 48.5734]; // ~750m à l'est (bearing 90°)
      
      // Rotation de 90° : de l'est (90°) vers le sud (180°)
      const rotatedPoint = rotatePoint(point, origin, 90);
      
      // Le point devrait maintenant être au sud (latitude plus petite)
      expect(rotatedPoint[1]).toBeLessThan(origin[1]);
      // Et presque sur la même longitude
      expect(rotatedPoint[0]).toBeCloseTo(origin[0], 3);
    });

    it("effectue une rotation de 180° correctement", () => {
      const origin = strasbourg;
      const point: [number, number] = [7.7621, 48.5734]; // ~750m à l'est
      
      // Rotation de 180° : inverse la direction
      const rotatedPoint = rotatePoint(point, origin, 180);
      
      // Le point devrait être à l'ouest (longitude plus petite)
      expect(rotatedPoint[0]).toBeLessThan(origin[0]);
      // Et à la même latitude
      expect(rotatedPoint[1]).toBeCloseTo(origin[1], 3);
      
      // Distance identique
      const distance = haversineDistance(origin, rotatedPoint);
      const originalDistance = haversineDistance(origin, point);
      expect(distance).toBeCloseTo(originalDistance, 0);
    });

    it("rotation de 360° ramène au point d'origine", () => {
      const origin = strasbourg;
      const point: [number, number] = [7.7621, 48.5734];
      
      const rotatedPoint = rotatePoint(point, origin, 360);
      
      expect(rotatedPoint[0]).toBeCloseTo(point[0], 4);
      expect(rotatedPoint[1]).toBeCloseTo(point[1], 4);
    });

    it("gère les angles négatifs", () => {
      const origin = strasbourg;
      const point: [number, number] = [7.7621, 48.5734];
      
      const rotatedPositive = rotatePoint(point, origin, 90);
      const rotatedNegative = rotatePoint(point, origin, -270);
      
      // -270° = +90°
      expect(rotatedNegative[0]).toBeCloseTo(rotatedPositive[0], 4);
      expect(rotatedNegative[1]).toBeCloseTo(rotatedPositive[1], 4);
    });
  });

  describe("rotatePolyline", () => {
    it("préserve le premier point (point de pivot)", () => {
      const polyline: [number, number][] = [
        strasbourg,
        [7.7621, 48.5734],
        [7.7721, 48.5734],
      ];
      
      const rotated = rotatePolyline(polyline, 45);
      
      expect(rotated[0]).toEqual(polyline[0]);
    });

    it("préserve les distances de tous les points au pivot", () => {
      const polyline = generateHorizontalPolyline(strasbourg, 150, 3);
      
      const originalDistances = polyline.map(point => 
        haversineDistance(polyline[0], point)
      );
      
      const rotated = rotatePolyline(polyline, 45);
      
      const rotatedDistances = rotated.map(point => 
        haversineDistance(rotated[0], point)
      );
      
      // Toutes les distances doivent être préservées
      for (let i = 0; i < originalDistances.length; i++) {
        expect(rotatedDistances[i]).toBeCloseTo(originalDistances[i], 0);
      }
    });

    it("préserve la longueur totale de la polyligne", () => {
      const polyline = generateHorizontalPolyline(strasbourg, 150, 3);
      
      const originalLength = haversineDistance(
        polyline[0],
        polyline[polyline.length - 1]
      );
      
      const rotated = rotatePolyline(polyline, 75);
      
      const rotatedLength = haversineDistance(
        rotated[0],
        rotated[rotated.length - 1]
      );
      
      expect(rotatedLength).toBeCloseTo(originalLength, 0);
    });

    it("préserve les longueurs des segments", () => {
      const polyline = generateHorizontalPolyline(strasbourg, 150, 3);
      
      const originalSegmentLengths = [];
      for (let i = 0; i < polyline.length - 1; i++) {
        originalSegmentLengths.push(
          haversineDistance(polyline[i], polyline[i + 1])
        );
      }
      
      const rotated = rotatePolyline(polyline, 60);
      
      const rotatedSegmentLengths = [];
      for (let i = 0; i < rotated.length - 1; i++) {
        rotatedSegmentLengths.push(
          haversineDistance(rotated[i], rotated[i + 1])
        );
      }
      
      for (let i = 0; i < originalSegmentLengths.length; i++) {
        expect(rotatedSegmentLengths[i]).toBeCloseTo(originalSegmentLengths[i], 0);
      }
    });

    it("gère une polyligne vide", () => {
      const polyline: [number, number][] = [];
      const rotated = rotatePolyline(polyline, 45);
      expect(rotated).toEqual([]);
    });

    it("gère une polyligne à un seul point", () => {
      const polyline: [number, number][] = [strasbourg];
      const rotated = rotatePolyline(polyline, 45);
      expect(rotated).toEqual(polyline);
    });

    it("rotation de 0° ne modifie pas la polyligne", () => {
      const polyline = generateHorizontalPolyline(strasbourg, 100, 2);
      const rotated = rotatePolyline(polyline, 0);
      
      for (let i = 0; i < polyline.length; i++) {
        expect(rotated[i][0]).toBeCloseTo(polyline[i][0], 6);
        expect(rotated[i][1]).toBeCloseTo(polyline[i][1], 6);
      }
    });

    it("rotation multiple cumulative", () => {
      const polyline = generateHorizontalPolyline(strasbourg, 100, 2);
      
      // Rotation de 90° deux fois = 180°
      const rotated90Once = rotatePolyline(polyline, 90);
      const rotated90Twice = rotatePolyline(rotated90Once, 90);
      
      // Devrait être équivalent à une rotation directe de 180°
      const rotated180 = rotatePolyline(polyline, 180);
      
      for (let i = 0; i < polyline.length; i++) {
        expect(rotated90Twice[i][0]).toBeCloseTo(rotated180[i][0], 3);
        expect(rotated90Twice[i][1]).toBeCloseTo(rotated180[i][1], 3);
      }
    });
  });

  describe("Précision géographique", () => {
    it("est plus précis que l'ancienne méthode approximative", () => {
      const testDistance = 1000; // 1km
      const lat = strasbourg[1];
      
      // Ancienne méthode (approximation)
      const deltaLonOld = testDistance / (111000 * Math.cos(lat * Math.PI / 180));
      const oldPoint: [number, number] = [strasbourg[0] + deltaLonOld, strasbourg[1]];
      const oldActualDistance = haversineDistance(strasbourg, oldPoint);
      const oldError = Math.abs(oldActualDistance - testDistance);
      
      // Nouvelle méthode (géographique)
      const newPolyline = generateHorizontalPolyline(strasbourg, testDistance, 1);
      const newActualDistance = haversineDistance(strasbourg, newPolyline[1]);
      const newError = Math.abs(newActualDistance - testDistance);
      
      // La nouvelle méthode doit être plus précise
      expect(newError).toBeLessThan(oldError);
      expect(newError).toBeLessThan(1); // Erreur < 1m
    });

    it("maintient la précision sur différentes latitudes", () => {
      // Tester à différentes latitudes
      const locations: [number, number][] = [
        [0, 0],        // Équateur
        [0, 45],       // Latitude moyenne
        [0, 60],       // Haute latitude
        [7.7521, 48.5734], // Strasbourg
      ];
      
      const distance = 500; // 500m
      
      locations.forEach(location => {
        const polyline = generateHorizontalPolyline(location, distance, 2);
        const actualDistance = haversineDistance(polyline[0], polyline[2]);
        
        // Précision < 0.5m partout
        expect(actualDistance).toBeCloseTo(distance, 0);
      });
    });
  });

  describe("Cas limites", () => {
    it("gère de très petites distances", () => {
      const polyline = generateHorizontalPolyline(strasbourg, 1, 1); // 1 mètre
      const distance = haversineDistance(polyline[0], polyline[1]);
      expect(distance).toBeCloseTo(1, 1);
    });

    it("gère de grandes distances", () => {
      const polyline = generateHorizontalPolyline(strasbourg, 10000, 1); // 10 km
      const distance = haversineDistance(polyline[0], polyline[1]);
      expect(distance).toBeCloseTo(10000, -1); // Précision à 10m près
    });

    it("gère de nombreux segments", () => {
      const polyline = generateHorizontalPolyline(strasbourg, 1000, 100);
      expect(polyline).toHaveLength(101);
      
      const totalDistance = haversineDistance(
        polyline[0],
        polyline[polyline.length - 1]
      );
      expect(totalDistance).toBeCloseTo(1000, 0);
    });
  });
});
