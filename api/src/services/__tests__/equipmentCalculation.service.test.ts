import { describe, it, expect } from "vitest";
import { calculateEquipmentCount } from "../equipmentCalculation.service";

describe("equipmentCalculation.service", () => {
  describe("calculateEquipmentCount", () => {
    it("should calculate equipment count for a simple straight line", () => {
      const result = calculateEquipmentCount({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734], // Point 1
            [7.7510, 48.5734], // Point 2 (environ 20m à l'est)
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
      });

      expect(result.equipmentSizeMeters).toBe(2);
      expect(result.numberOfSegments).toBe(1);
      expect(result.longitudinalCount).toBeGreaterThan(0);
      expect(result.lateralCount).toBe(0);
      expect(result.totalCount).toBe(result.longitudinalCount);
      expect(result.totalLength).toBeGreaterThan(0);
    });

    it("should calculate equipment count with width specified", () => {
      const result = calculateEquipmentCount({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
        width: 4, // 4 mètres de large
      });

      expect(result.equipmentSizeMeters).toBe(2);
      expect(result.width).toBe(4);
      expect(result.lateralCount).toBeGreaterThan(0);
      expect(result.totalCount).toBe(result.longitudinalCount + result.lateralCount);
    });

    it("should handle multi-segment polyline", () => {
      const result = calculateEquipmentCount({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
            [7.7510, 48.5737], // 3 points = 2 segments
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
        width: 4,
      });

      expect(result.numberOfSegments).toBe(2);
      expect(result.lateralCount).toBeGreaterThan(0);
      // Avec 2 segments et une largeur, on devrait avoir des équipements latéraux
      const expectedLateralPerSegment = Math.ceil(4 / 2); // width / equipmentSize
      expect(result.lateralCount).toBe(2 * expectedLateralPerSegment * 2); // 2 côtés, 2 segments
    });

    it("should parse equipment size correctly for different formats", () => {
      // Format simple "2m"
      const result1 = calculateEquipmentCount({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7508, 48.5734],
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
      });
      expect(result1.equipmentSizeMeters).toBe(2);

      // Format décimal "9.35m"
      const result2 = calculateEquipmentCount({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7508, 48.5734],
          ],
        },
        equipmentTypeId: 2,
        equipmentSize: "9.35m",
      });
      expect(result2.equipmentSizeMeters).toBe(9.35);

      // Format 3D "0.6x0.6x1m" (doit prendre la dernière dimension)
      const result3 = calculateEquipmentCount({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7508, 48.5734],
          ],
        },
        equipmentTypeId: 3,
        equipmentSize: "0.6x0.6x1m",
      });
      expect(result3.equipmentSizeMeters).toBe(1);
    });

    it("should round up longitudinal count to cover full length", () => {
      // Une ligne de ~20m avec des équipements de 2m devrait nécessiter 10 équipements
      const result = calculateEquipmentCount({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7517, 48.5734], // environ 60-70m à l'est
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
      });

      // Vérifier que le nombre est arrondi au supérieur
      expect(result.longitudinalCount).toBe(Math.ceil(result.totalLength / 2));
    });

    it("should calculate correct total with lateral equipment", () => {
      const result = calculateEquipmentCount({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
        width: 4,
      });

      expect(result.totalCount).toBe(result.longitudinalCount + result.lateralCount);
    });

    it("should handle very small equipment sizes", () => {
      const result = calculateEquipmentCount({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7508, 48.5734],
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "0.95m",
      });

      expect(result.equipmentSizeMeters).toBe(0.95);
      expect(result.longitudinalCount).toBeGreaterThan(0);
    });

    it("should handle zero width as no lateral equipment", () => {
      const result = calculateEquipmentCount({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
        width: 0,
      });

      expect(result.lateralCount).toBe(0);
      expect(result.totalCount).toBe(result.longitudinalCount);
    });

    it("should return rounded total length to 2 decimals", () => {
      const result = calculateEquipmentCount({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
      });

      // Vérifier que totalLength est arrondi à 2 décimales
      expect(result.totalLength).toBe(Math.round(result.totalLength * 100) / 100);
    });
  });
});
