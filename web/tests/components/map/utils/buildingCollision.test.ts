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

    it("should detect collision with line crossing building", async () => {
      const line: [number, number][] = [
        [7.754, 48.584],
        [7.756, 48.586],
      ];
      const osmFeatures = {
        features: [
          {
            properties: { building: "yes", name: "Maison" },
            geometry: {
              type: "Polygon",
              coordinates: [
                [
                  [7.755, 48.585],
                  [7.7552, 48.585],
                  [7.7552, 48.5852],
                  [7.755, 48.5852],
                  [7.755, 48.585],
                ],
              ],
            },
          },
        ],
      };
      const result = await checkBuildingCollision(line, osmFeatures);
      
      expect(result.hasCollision).toBe(true);
      expect(result.buildingNames).toContain("Maison");
    });

    it("should detect when line point is inside building", async () => {
      const line: [number, number][] = [
        [7.7551, 48.5851],
        [7.757, 48.587],
      ];
      const osmFeatures = {
        features: [
          {
            properties: { building: "yes", name: "Building A" },
            geometry: {
              type: "Polygon",
              coordinates: [
                [
                  [7.755, 48.585],
                  [7.756, 48.585],
                  [7.756, 48.586],
                  [7.755, 48.586],
                  [7.755, 48.585],
                ],
              ],
            },
          },
        ],
      };
      const result = await checkBuildingCollision(line, osmFeatures);
      
      expect(result.hasCollision).toBe(true);
      expect(result.buildingNames).toContain("Building A");
    });

    it("should handle building without name", async () => {
      const line: [number, number][] = [
        [7.754, 48.584],
        [7.756, 48.586],
      ];
      const osmFeatures = {
        features: [
          {
            properties: { building: "yes" },
            geometry: {
              type: "Polygon",
              coordinates: [
                [
                  [7.755, 48.585],
                  [7.7552, 48.585],
                  [7.7552, 48.5852],
                  [7.755, 48.5852],
                  [7.755, 48.585],
                ],
              ],
            },
          },
        ],
      };
      const result = await checkBuildingCollision(line, osmFeatures);
      
      expect(result.hasCollision).toBe(true);
      expect(result.buildingNames).toContain("Bâtiment sans nom");
    });

    it("should handle building from tags property", async () => {
      const line: [number, number][] = [
        [7.754, 48.584],
        [7.756, 48.586],
      ];
      const osmFeatures = {
        features: [
          {
            properties: { tags: { building: "residential", name: "Residence" } },
            geometry: {
              type: "Polygon",
              coordinates: [
                [
                  [7.755, 48.585],
                  [7.7552, 48.585],
                  [7.7552, 48.5852],
                  [7.755, 48.5852],
                  [7.755, 48.585],
                ],
              ],
            },
          },
        ],
      };
      const result = await checkBuildingCollision(line, osmFeatures);
      
      expect(result.hasCollision).toBe(true);
      expect(result.buildingNames).toContain("Residence");
    });

    it("should handle MultiPolygon geometry", async () => {
      const line: [number, number][] = [
        [7.754, 48.584],
        [7.756, 48.586],
      ];
      const osmFeatures = {
        features: [
          {
            properties: { building: "yes", name: "Multi Building" },
            geometry: {
              type: "MultiPolygon",
              coordinates: [
                [
                  [
                    [7.755, 48.585],
                    [7.7552, 48.585],
                    [7.7552, 48.5852],
                    [7.755, 48.5852],
                    [7.755, 48.585],
                  ],
                ],
              ],
            },
          },
        ],
      };
      const result = await checkBuildingCollision(line, osmFeatures);
      
      expect(result.hasCollision).toBe(true);
      expect(result.buildingNames).toContain("Multi Building");
    });

    it("should skip features without proper geometry", async () => {
      const line: [number, number][] = [
        [7.754, 48.584],
        [7.756, 48.586],
      ];
      const osmFeatures = {
        features: [
          {
            properties: {
              building: "yes",
              name: "Way Building",
            },
            geometry: { type: "Way" },
          },
        ],
      };
      const result = await checkBuildingCollision(line, osmFeatures);
      
      expect(result.hasCollision).toBe(false);
      expect(result.buildingNames).toEqual([]);
    });

    it("should skip non-building features", async () => {
      const line: [number, number][] = [
        [7.754, 48.584],
        [7.756, 48.586],
      ];
      const osmFeatures = {
        features: [
          {
            properties: { amenity: "park", name: "Park" },
            geometry: {
              type: "Polygon",
              coordinates: [
                [
                  [7.755, 48.585],
                  [7.7552, 48.585],
                  [7.7552, 48.5852],
                  [7.755, 48.5852],
                  [7.755, 48.585],
                ],
              ],
            },
          },
        ],
      };
      const result = await checkBuildingCollision(line, osmFeatures);
      
      expect(result.hasCollision).toBe(false);
      expect(result.buildingNames).toEqual([]);
    });

    it("should handle feature with geometry in properties", async () => {
      const line: [number, number][] = [
        [7.754, 48.584],
        [7.756, 48.586],
      ];
      const osmFeatures = {
        features: [
          {
            properties: {
              building: "yes",
              name: "Prop Geom Building",
              geometry: {
                type: "Polygon",
                coordinates: [
                  [
                    [7.755, 48.585],
                    [7.7552, 48.585],
                    [7.7552, 48.5852],
                    [7.755, 48.5852],
                    [7.755, 48.585],
                  ],
                ],
              },
            },
          },
        ],
      };
      const result = await checkBuildingCollision(line, osmFeatures);
      
      expect(result.hasCollision).toBe(true);
      expect(result.buildingNames).toContain("Prop Geom Building");
    });

    it("should handle multiple colliding buildings", async () => {
      const line: [number, number][] = [
        [7.754, 48.584],
        [7.758, 48.588],
      ];
      const osmFeatures = {
        features: [
          {
            properties: { building: "yes", name: "Building 1" },
            geometry: {
              type: "Polygon",
              coordinates: [
                [
                  [7.755, 48.585],
                  [7.7552, 48.585],
                  [7.7552, 48.5852],
                  [7.755, 48.5852],
                  [7.755, 48.585],
                ],
              ],
            },
          },
          {
            properties: { building: "yes", name: "Building 2" },
            geometry: {
              type: "Polygon",
              coordinates: [
                [
                  [7.757, 48.587],
                  [7.7572, 48.587],
                  [7.7572, 48.5872],
                  [7.757, 48.5872],
                  [7.757, 48.587],
                ],
              ],
            },
          },
        ],
      };
      const result = await checkBuildingCollision(line, osmFeatures);
      
      expect(result.hasCollision).toBe(true);
      expect(result.buildingNames.length).toBeGreaterThan(0);
    });

    it("should handle undefined osmFeatures", async () => {
      const line: [number, number][] = [[7.75, 48.58]];
      const result = await checkBuildingCollision(line, undefined);
      
      expect(result.hasCollision).toBe(false);
      expect(result.buildingNames).toEqual([]);
    });

    it("should handle features without geometry", async () => {
      const line: [number, number][] = [[7.75, 48.58]];
      const osmFeatures = {
        features: [
          {
            properties: { building: "yes", name: "Test" },
          },
        ],
      };
      const result = await checkBuildingCollision(line, osmFeatures);
      
      expect(result.hasCollision).toBe(false);
    });

    it("should handle line with single point", async () => {
      const line: [number, number][] = [[7.75, 48.58]];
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
      
      expect(result.hasCollision).toBe(false);
    });
  });
});
