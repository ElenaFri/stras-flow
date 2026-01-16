import { describe, it, expect } from "vitest";
import { isPointInPolygon, isPointInGeometries } from "~/components/map/utils/geometry";

describe("geometry utils", () => {
  describe("isPointInPolygon", () => {
    const squarePolygon: [number, number][] = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ];

    it("returns true for point inside polygon", () => {
      expect(isPointInPolygon([5, 5], squarePolygon)).toBe(true);
    });

    it("returns false for point outside polygon", () => {
      expect(isPointInPolygon([15, 15], squarePolygon)).toBe(false);
    });

    it("returns false for point on edge", () => {
      expect(isPointInPolygon([10, 5], squarePolygon)).toBe(false);
    });

    it("returns true for point at corner", () => {
      expect(isPointInPolygon([0, 0], squarePolygon)).toBe(true);
    });

    it("handles triangle polygon", () => {
      const triangle: [number, number][] = [
        [0, 0],
        [10, 0],
        [5, 10],
      ];

      expect(isPointInPolygon([5, 5], triangle)).toBe(true);
      expect(isPointInPolygon([15, 5], triangle)).toBe(false);
    });

    it("handles complex polygon", () => {
      const complex: [number, number][] = [
        [0, 0],
        [5, 5],
        [10, 0],
        [10, 10],
        [0, 10],
      ];

      expect(isPointInPolygon([5, 7], complex)).toBe(true);
      expect(isPointInPolygon([5, 2], complex)).toBe(false);
    });

    it("handles negative coordinates", () => {
      const negPolygon: [number, number][] = [
        [-10, -10],
        [0, -10],
        [0, 0],
        [-10, 0],
      ];

      expect(isPointInPolygon([-5, -5], negPolygon)).toBe(true);
      expect(isPointInPolygon([5, 5], negPolygon)).toBe(false);
    });

    it("handles point at origin", () => {
      expect(isPointInPolygon([0, 0], squarePolygon)).toBe(true);
    });

    it("handles very small polygon", () => {
      const tiny: [number, number][] = [
        [0, 0],
        [0.1, 0],
        [0.1, 0.1],
        [0, 0.1],
      ];

      expect(isPointInPolygon([0.05, 0.05], tiny)).toBe(true);
      expect(isPointInPolygon([0.2, 0.2], tiny)).toBe(false);
    });

    it("handles large coordinates", () => {
      const large: [number, number][] = [
        [1000, 1000],
        [2000, 1000],
        [2000, 2000],
        [1000, 2000],
      ];

      expect(isPointInPolygon([1500, 1500], large)).toBe(true);
      expect(isPointInPolygon([500, 500], large)).toBe(false);
    });
  });

  describe("isPointInGeometries", () => {
    const squareGeometry = {
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [10, 0],
          [10, 10],
          [0, 10],
        ],
      ],
    };

    it("returns true when point is inside geometry", () => {
      expect(isPointInGeometries([5, 5], [{ coordinates: squareGeometry }])).toBe(true);
    });

    it("returns false when point is outside geometry", () => {
      expect(isPointInGeometries([15, 15], [{ coordinates: squareGeometry }])).toBe(false);
    });

    it("returns false for empty geometries array", () => {
      expect(isPointInGeometries([5, 5], [])).toBe(false);
    });

    it("returns false for null geometries", () => {
      expect(isPointInGeometries([5, 5], null as any)).toBe(false);
    });

    it("returns false for undefined geometries", () => {
      expect(isPointInGeometries([5, 5], undefined as any)).toBe(false);
    });

    it("checks multiple geometries", () => {
      const geom1 = {
        type: "Polygon",
        coordinates: [
          [
            [0, 0],
            [5, 0],
            [5, 5],
            [0, 5],
          ],
        ],
      };

      const geom2 = {
        type: "Polygon",
        coordinates: [
          [
            [10, 10],
            [20, 10],
            [20, 20],
            [10, 20],
          ],
        ],
      };

      expect(
        isPointInGeometries([3, 3], [{ coordinates: geom1 }, { coordinates: geom2 }])
      ).toBe(true);
      expect(
        isPointInGeometries([15, 15], [{ coordinates: geom1 }, { coordinates: geom2 }])
      ).toBe(true);
      expect(
        isPointInGeometries([7, 7], [{ coordinates: geom1 }, { coordinates: geom2 }])
      ).toBe(false);
    });

    it("handles geometry with Prisma structure", () => {
      // Geometry with Prisma wrapper: { coordinates: <GeoJSON> }
      const prismaGeometry = {
        coordinates: {
          type: "Polygon",
          coordinates: [
            [
              [0, 0],
              [10, 0],
              [10, 10],
              [0, 10],
            ],
          ],
        },
      };

      expect(isPointInGeometries([5, 5], [prismaGeometry])).toBe(true);
    });

    it("ignores non-Polygon geometries", () => {
      const pointGeometry = {
        type: "Point",
        coordinates: [5, 5],
      };

      expect(isPointInGeometries([5, 5], [{ coordinates: pointGeometry }])).toBe(false);
    });

    it("ignores geometries without type", () => {
      const noType = {
        coordinates: [
          [
            [0, 0],
            [10, 0],
            [10, 10],
            [0, 10],
          ],
        ],
      };

      expect(isPointInGeometries([5, 5], [{ coordinates: noType }])).toBe(false);
    });

    it("ignores geometries without coordinates", () => {
      const noCoords = {
        type: "Polygon",
      };

      expect(isPointInGeometries([5, 5], [{ coordinates: noCoords }])).toBe(false);
    });

    it("handles malformed coordinates array", () => {
      const malformed = {
        type: "Polygon",
        coordinates: [],
      };

      expect(isPointInGeometries([5, 5], [{ coordinates: malformed }])).toBe(false);
    });

    it("returns true on first matching geometry", () => {
      const geom1 = {
        type: "Polygon",
        coordinates: [
          [
            [0, 0],
            [5, 0],
            [5, 5],
            [0, 5],
          ],
        ],
      };

      const geom2 = {
        type: "Polygon",
        coordinates: [
          [
            [10, 10],
            [20, 10],
            [20, 20],
            [10, 20],
          ],
        ],
      };

      // Point is in first geometry, should return immediately
      expect(
        isPointInGeometries([3, 3], [{ coordinates: geom1 }, { coordinates: geom2 }])
      ).toBe(true);
    });
  });

  describe("Edge Cases", () => {
    it("handles point exactly on polygon boundary", () => {
      const polygon: [number, number][] = [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ];

      // Points on some edges (behavior varies by algorithm implementation)
      expect(isPointInPolygon([5, 0], polygon)).toBe(true);
      expect(isPointInPolygon([0, 5], polygon)).toBe(true);
      
      // Points clearly inside
      expect(isPointInPolygon([5, 5], polygon)).toBe(true);
    });

    it("handles horizontal ray passing through vertex", () => {
      const polygon: [number, number][] = [
        [0, 0],
        [10, 5],
        [0, 10],
      ];

      expect(isPointInPolygon([5, 5], polygon)).toBe(true);
      expect(isPointInPolygon([15, 5], polygon)).toBe(false);
    });

    it("handles concave polygon", () => {
      const concave: [number, number][] = [
        [0, 0],
        [10, 0],
        [10, 5],
        [5, 5],
        [5, 10],
        [0, 10],
      ];

      expect(isPointInPolygon([3, 7], concave)).toBe(true);
      expect(isPointInPolygon([7, 7], concave)).toBe(false);
    });

    it("handles real-world GPS coordinates", () => {
      const strasbourgZone: [number, number][] = [
        [7.75, 48.57],
        [7.76, 48.57],
        [7.76, 48.58],
        [7.75, 48.58],
      ];

      expect(isPointInPolygon([7.755, 48.575], strasbourgZone)).toBe(true);
      expect(isPointInPolygon([7.77, 48.59], strasbourgZone)).toBe(false);
    });
  });
});
