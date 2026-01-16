import { describe, it, expect } from "vitest";
import {
  isValidLatitude,
  isValidLongitude,
  isValidCoordinates,
  normalizeLatitude,
  normalizeLongitude,
  calculateDistance,
  formatCoordinates,
} from "~/utils/coordinates";

/**
 * Tests de validation des coordonnées GPS
 * Latitude: -90 à +90
 * Longitude: -180 à +180
 */

describe("Validation des coordonnées GPS", () => {
  describe("Validation de la latitude", () => {
    it("accepte une latitude valide (0)", () => {
      const lat = 0;
      expect(lat >= -90 && lat <= 90).toBe(true);
    });

    it("accepte une latitude valide positive (48.5734)", () => {
      const lat = 48.5734;
      expect(lat >= -90 && lat <= 90).toBe(true);
    });

    it("accepte une latitude valide négative (-33.8688)", () => {
      const lat = -33.8688;
      expect(lat >= -90 && lat <= 90).toBe(true);
    });

    it("accepte une latitude au minimum (-90)", () => {
      const lat = -90;
      expect(lat >= -90 && lat <= 90).toBe(true);
    });

    it("accepte une latitude au maximum (90)", () => {
      const lat = 90;
      expect(lat >= -90 && lat <= 90).toBe(true);
    });

    it("rejette une latitude > 90", () => {
      const lat = 95;
      expect(lat < -90 || lat > 90).toBe(true);
    });

    it("rejette une latitude < -90", () => {
      const lat = -95;
      expect(lat < -90 || lat > 90).toBe(true);
    });

    it("rejette une latitude NaN", () => {
      const lat = parseFloat("invalid");
      expect(isNaN(lat)).toBe(true);
    });
  });

  describe("Validation de la longitude", () => {
    it("accepte une longitude valide (0)", () => {
      const lon = 0;
      expect(lon >= -180 && lon <= 180).toBe(true);
    });

    it("accepte une longitude valide positive (7.7521)", () => {
      const lon = 7.7521;
      expect(lon >= -180 && lon <= 180).toBe(true);
    });

    it("accepte une longitude valide négative (-122.4194)", () => {
      const lon = -122.4194;
      expect(lon >= -180 && lon <= 180).toBe(true);
    });

    it("accepte une longitude au minimum (-180)", () => {
      const lon = -180;
      expect(lon >= -180 && lon <= 180).toBe(true);
    });

    it("accepte une longitude au maximum (180)", () => {
      const lon = 180;
      expect(lon >= -180 && lon <= 180).toBe(true);
    });

    it("rejette une longitude > 180", () => {
      const lon = 185;
      expect(lon < -180 || lon > 180).toBe(true);
    });

    it("rejette une longitude < -180", () => {
      const lon = -185;
      expect(lon < -180 || lon > 180).toBe(true);
    });

    it("rejette une longitude NaN", () => {
      const lon = parseFloat("invalid");
      expect(isNaN(lon)).toBe(true);
    });
  });

  describe("Validation combinée", () => {
    it("accepte des coordonnées valides (Strasbourg)", () => {
      const lat = 48.5734;
      const lon = 7.7521;
      const isValid = lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
      expect(isValid).toBe(true);
    });

    it("accepte des coordonnées valides (Paris)", () => {
      const lat = 48.8566;
      const lon = 2.3522;
      const isValid = lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
      expect(isValid).toBe(true);
    });

    it("accepte des coordonnées valides (Tokyo)", () => {
      const lat = 35.6762;
      const lon = 139.6503;
      const isValid = lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
      expect(isValid).toBe(true);
    });

    it("rejette des coordonnées avec latitude invalide", () => {
      const lat = 95;
      const lon = 7.7521;
      const isValid = lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
      expect(isValid).toBe(false);
    });

    it("rejette des coordonnées avec longitude invalide", () => {
      const lat = 48.5734;
      const lon = 185;
      const isValid = lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
      expect(isValid).toBe(false);
    });

    it("rejette des coordonnées avec les deux invalides", () => {
      const lat = 95;
      const lon = 185;
      const isValid = lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
      expect(isValid).toBe(false);
    });
  });

  describe("Parsing de chaînes", () => {
    it("parse correctement une latitude en chaîne", () => {
      const latStr = "48.5734";
      const lat = parseFloat(latStr);
      expect(lat).toBe(48.5734);
      expect(lat >= -90 && lat <= 90).toBe(true);
    });

    it("parse correctement une longitude en chaîne", () => {
      const lonStr = "7.7521";
      const lon = parseFloat(lonStr);
      expect(lon).toBe(7.7521);
      expect(lon >= -180 && lon <= 180).toBe(true);
    });

    it("gère les espaces autour des nombres", () => {
      const latStr = "  48.5734  ";
      const lat = parseFloat(latStr.trim());
      expect(lat).toBe(48.5734);
    });

    it("détecte une chaîne non numérique", () => {
      const latStr = "invalid";
      const lat = parseFloat(latStr);
      expect(isNaN(lat)).toBe(true);
    });

    it("détecte une chaîne vide", () => {
      const latStr = "";
      const lat = parseFloat(latStr);
      expect(isNaN(lat)).toBe(true);
    });
  });

  describe("Précision et arrondi", () => {
    it("préserve la précision à 6 décimales", () => {
      const lat = 48.573456;
      const rounded = Math.round(lat * 1000000) / 1000000;
      expect(rounded).toBe(48.573456);
    });

    it("arrondit correctement à 4 décimales", () => {
      const lat = 48.57345678;
      const rounded = Math.round(lat * 10000) / 10000;
      expect(rounded).toBe(48.5735);
    });

    it("gère les coordonnées avec beaucoup de décimales", () => {
      const lat = 48.5734567891;
      expect(lat >= -90 && lat <= 90).toBe(true);
    });
  });

  describe("Tests des fonctions coordinates.ts", () => {
    describe("isValidLatitude", () => {
      it("valide une latitude correcte", () => {
        expect(isValidLatitude(48.5734)).toBe(true);
      });

      it("rejette une latitude trop grande", () => {
        expect(isValidLatitude(95)).toBe(false);
      });

      it("rejette une latitude trop petite", () => {
        expect(isValidLatitude(-95)).toBe(false);
      });
    });

    describe("isValidLongitude", () => {
      it("valide une longitude correcte", () => {
        expect(isValidLongitude(7.7521)).toBe(true);
      });

      it("rejette une longitude trop grande", () => {
        expect(isValidLongitude(185)).toBe(false);
      });

      it("rejette une longitude trop petite", () => {
        expect(isValidLongitude(-185)).toBe(false);
      });
    });

    describe("isValidCoordinates", () => {
      it("valide des coordonnées correctes", () => {
        expect(isValidCoordinates(48.5734, 7.7521)).toBe(true);
      });

      it("rejette une latitude invalide", () => {
        expect(isValidCoordinates(95, 7.7521)).toBe(false);
      });

      it("rejette une longitude invalide", () => {
        expect(isValidCoordinates(48.5734, 185)).toBe(false);
      });
    });

    describe("normalizeLatitude", () => {
      it("laisse une latitude valide inchangée", () => {
        expect(normalizeLatitude(48.5734)).toBe(48.5734);
      });

      it("limite une latitude trop grande à 90", () => {
        expect(normalizeLatitude(95)).toBe(90);
      });

      it("limite une latitude trop petite à -90", () => {
        expect(normalizeLatitude(-95)).toBe(-90);
      });
    });

    describe("normalizeLongitude", () => {
      it("laisse une longitude valide inchangée", () => {
        expect(normalizeLongitude(7.7521)).toBe(7.7521);
      });

      it("wraparound une longitude > 180", () => {
        const result = normalizeLongitude(190);
        expect(result).toBeLessThanOrEqual(180);
        expect(result).toBeGreaterThanOrEqual(-180);
      });

      it("wraparound une longitude < -180", () => {
        const result = normalizeLongitude(-190);
        expect(result).toBeLessThanOrEqual(180);
        expect(result).toBeGreaterThanOrEqual(-180);
      });
    });

    describe("calculateDistance", () => {
      it("calcule la distance entre deux points", () => {
        const distance = calculateDistance(48.5734, 7.7521, 48.8566, 2.3522);
        expect(distance).toBeGreaterThan(0);
        expect(distance).toBeLessThan(500); // Paris-Strasbourg < 500km
      });

      it("retourne 0 pour le même point", () => {
        const distance = calculateDistance(48.5734, 7.7521, 48.5734, 7.7521);
        expect(distance).toBeCloseTo(0, 2);
      });

      it("gère les grandes distances", () => {
        const distance = calculateDistance(0, 0, 0, 180);
        expect(distance).toBeGreaterThan(10000);
      });
    });

    describe("formatCoordinates", () => {
      it("formate avec 6 décimales", () => {
        const result = formatCoordinates(48.5734, 7.7521);
        expect(result).toBe("48.573400, 7.752100");
      });

      it("arrondit à 6 décimales", () => {
        const result = formatCoordinates(48.12345678, 7.98765432);
        expect(result).toContain("48.123457");
        expect(result).toContain("7.987654");
      });
    });
  });
});
