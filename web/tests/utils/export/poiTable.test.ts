import { describe, it, expect } from "vitest";
import { estimatePOIRowHeight } from "~/components/export/utils/poiTable";
import type { POI } from "~/components/export/utils/poiTable";

describe("poiTable utils", () => {
  describe("estimatePOIRowHeight", () => {
    it("should return minimum height of 15 for POI with no equipments", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
      };

      const height = estimatePOIRowHeight(poi);
      expect(height).toBe(15);
    });

    it("should return minimum height for empty equipments array", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        equipments: [],
      };

      const height = estimatePOIRowHeight(poi);
      expect(height).toBe(15);
    });

    it("should calculate height based on equipment count", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        equipments: [
          { id: 1, typeId: 1, elements: 5 },
          { id: 2, typeId: 2, elements: 3 },
        ],
      };

      // 2 equipments * 6 + 12 = 24
      const height = estimatePOIRowHeight(poi);
      expect(height).toBe(24);
    });

    it("should handle single equipment", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        equipments: [{ id: 1, typeId: 1, elements: 10 }],
      };

      // 1 equipment * 6 + 12 = 18
      const height = estimatePOIRowHeight(poi);
      expect(height).toBe(18);
    });

    it("should handle many equipments", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        equipments: [
          { id: 1, typeId: 1, elements: 1 },
          { id: 2, typeId: 2, elements: 1 },
          { id: 3, typeId: 3, elements: 1 },
          { id: 4, typeId: 4, elements: 1 },
          { id: 5, typeId: 5, elements: 1 },
        ],
      };

      // 5 equipments * 6 + 12 = 42
      const height = estimatePOIRowHeight(poi);
      expect(height).toBe(42);
    });

    it("should always return at least 15", () => {
      // Even with 0 equipments explicitly
      const poi: POI = {
        id: 1,
        name: "Test POI",
        equipments: [],
      };

      const height = estimatePOIRowHeight(poi);
      expect(height).toBeGreaterThanOrEqual(15);
    });

    it("should handle POI with all optional fields", () => {
      const poi: POI = {
        id: 1,
        name: "Complete POI",
        address: "123 Main St",
        zipCode: "67000",
        city: "Strasbourg",
        comment: "Test comment",
        photos: [{ id: 1 }, { id: 2 }],
        equipments: [
          { id: 1, typeId: 1, elements: 5, type: { name: "Barrière" } },
        ],
      };

      // 1 equipment * 6 + 12 = 18
      const height = estimatePOIRowHeight(poi);
      expect(height).toBe(18);
    });
  });
});
