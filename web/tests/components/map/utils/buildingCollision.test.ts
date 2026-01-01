import { describe, it, expect } from "vitest";
import { checkBuildingCollision } from "~/components/map/utils/buildingCollision";

describe("buildingCollision utilities", () => {
  describe("checkBuildingCollision", () => {
    it("should check collision and return object with hasCollision and buildingNames", async () => {
      const line: [number, number][] = [
        [7.75, 48.58],
        [7.76, 48.59],
      ];
      const osmFeatures = { features: [] };
      const result = await checkBuildingCollision(line, osmFeatures);
      
      expect(result).toHaveProperty("hasCollision");
      expect(result).toHaveProperty("buildingNames");
      expect(typeof result.hasCollision).toBe("boolean");
      expect(Array.isArray(result.buildingNames)).toBe(true);
    });

    it("should handle empty line", async () => {
      const osmFeatures = { features: [] };
      const result = await checkBuildingCollision([], osmFeatures);
      
      expect(result.hasCollision).toBe(false);
      expect(result.buildingNames).toEqual([]);
    });

    it("should handle null osmFeatures", async () => {
      const line: [number, number][] = [[7.75, 48.58]];
      const result = await checkBuildingCollision(line, null);
      
      expect(result.hasCollision).toBe(false);
      expect(result.buildingNames).toEqual([]);
    });

    it("should work with multiple coordinates", async () => {
      const line: [number, number][] = [
        [7.75, 48.58],
        [7.755, 48.585],
        [7.76, 48.59],
      ];
      const osmFeatures = {
        features: [
          {
            properties: { building: "yes", name: "Test Building" },
            geometry: {
              type: "Polygon",
              coordinates: [
                [
                  [7.77, 48.60],
                  [7.78, 48.60],
                  [7.78, 48.61],
                  [7.77, 48.61],
                  [7.77, 48.60],
                ],
              ],
            },
          },
        ],
      };
      const result = await checkBuildingCollision(line, osmFeatures);
      
      expect(result).toHaveProperty("hasCollision");
      expect(result).toHaveProperty("buildingNames");
    });
  });
});
