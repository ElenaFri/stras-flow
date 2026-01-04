import { describe, it, expect } from "vitest";
import {
  simpleMultiWordMatch,
  extractCoordinates,
  searchOSMFeatures,
  formatSearchResults,
} from "~/components/map/utils/searchHelpers";

describe("searchHelpers", () => {
  describe("simpleMultiWordMatch", () => {
    it("trouve une correspondance exacte", () => {
      const result = simpleMultiWordMatch("rue jean", ["Rue Jean Jaures"]);
      expect(result.match).toBe(true);
      expect(result.score).toBeGreaterThan(0);
    });

    it("trouve une correspondance partielle", () => {
      const result = simpleMultiWordMatch("jean", ["Rue Jean Jaures"]);
      expect(result.match).toBe(true);
      expect(result.score).toBeGreaterThan(0);
    });

    it("trouve une correspondance multi-mots", () => {
      const result = simpleMultiWordMatch("rue jean", ["Rue Jean Jaures"]);
      expect(result.match).toBe(true);
      expect(result.score).toBeGreaterThan(0);
    });

    it("est insensible à la casse", () => {
      const result = simpleMultiWordMatch("RUE JEAN", ["rue jean jaures"]);
      expect(result.match).toBe(true);
    });

    it("recherche exacte sur les accents", () => {
      const result = simpleMultiWordMatch("jaurès", ["Jaurès"]);
      expect(result.match).toBe(true);
    });

    it("ne trouve pas de correspondance si aucun mot ne correspond", () => {
      const result = simpleMultiWordMatch("xyz", ["Rue Jean Jaures"]);
      expect(result.match).toBe(false);
      expect(result.score).toBe(0);
    });

    it("trouve plusieurs mots peu importe l'ordre", () => {
      const result1 = simpleMultiWordMatch("rue jean", ["Rue Jean Jaures"]);
      const result2 = simpleMultiWordMatch("jean rue", ["Rue Jean Jaures"]);

      expect(result1.match).toBe(true);
      expect(result2.match).toBe(true);
      expect(result1.score).toBeGreaterThan(0);
      expect(result2.score).toBeGreaterThan(0);
    });

    it("gère les chaînes vides", () => {
      const result = simpleMultiWordMatch("", ["Rue Jean"]);
      expect(result.match).toBe(false);
      expect(result.score).toBe(0);
    });

    it("gère les tableaux vides", () => {
      const result = simpleMultiWordMatch("test", []);
      expect(result.match).toBe(false);
      expect(result.score).toBe(0);
    });

    it("cherche dans plusieurs champs", () => {
      const result = simpleMultiWordMatch("strasbourg", [
        "Pharmacie",
        "Rue Jean Jaures",
        "Strasbourg",
      ]);
      expect(result.match).toBe(true);
      expect(result.score).toBeGreaterThan(0);
    });
  });

  describe("extractCoordinates", () => {
    it("should extract Point coordinates and swap to [lat, lon]", () => {
      const feature = {
        geometry: {
          type: "Point",
          coordinates: [7.75, 48.58], // [lon, lat] in GeoJSON
        },
        properties: {},
      };
      const result = extractCoordinates(feature);
      expect(result).toEqual([48.58, 7.75]); // [lat, lon] output
    });

    it("should extract Polygon coordinates from first point", () => {
      const feature = {
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [7.75, 48.58],
              [7.76, 48.59],
              [7.75, 48.58],
            ],
          ],
        },
        properties: {},
      };
      const result = extractCoordinates(feature);
      expect(result).toEqual([48.58, 7.75]);
    });

    it("should extract LineString coordinates from first point", () => {
      const feature = {
        geometry: {
          type: "LineString",
          coordinates: [
            [7.75, 48.58],
            [7.76, 48.59],
          ],
        },
        properties: {},
      };
      const result = extractCoordinates(feature);
      expect(result).toEqual([48.58, 7.75]);
    });

    it("should handle other geometry types with fallback", () => {
      const feature = {
        geometry: {
          type: "MultiPoint",
          coordinates: [[7.75, 48.58]],
        },
        properties: {},
      };
      const result = extractCoordinates(feature);
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(2);
    });
  });

  describe("searchOSMFeatures", () => {
    const mockOSMData = {
      features: [
        {
          geometry: { type: "Point", coordinates: [7.75, 48.58] },
          properties: {
            name: "Place Kléber",
            "addr:street": "Place Kléber",
          },
        },
        {
          geometry: { type: "Point", coordinates: [7.76, 48.59] },
          properties: {
            name: "Cathédrale de Strasbourg",
            "addr:street": "Rue Mercière",
            "addr:housenumber": "10",
          },
        },
        {
          geometry: { type: "Point", coordinates: [7.77, 48.60] },
          properties: {
            "contact:street": "Avenue des Vosges",
            "contact:housenumber": "25",
          },
        },
        {
          geometry: { type: "Point", coordinates: [7.78, 48.61] },
          properties: {
            name: "Pharmacie",
            "addr:street": "Rue Jean Jaurès",
          },
        },
      ],
    };

    it("should search by feature name", () => {
      const results = searchOSMFeatures("kléber", mockOSMData);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].properties.name).toContain("Kléber");
    });

    it("should search by street name only", () => {
      const results = searchOSMFeatures("mercière", mockOSMData);
      expect(results.length).toBeGreaterThan(0);
    });

    it("should search by street number and name", () => {
      const results = searchOSMFeatures("10 mercière", mockOSMData);
      expect(results.length).toBeGreaterThan(0);
    });

    it("should search in contact:street field", () => {
      const results = searchOSMFeatures("vosges", mockOSMData);
      expect(results.length).toBeGreaterThan(0);
    });

    it("should be case insensitive for search", () => {
      const results = searchOSMFeatures("CATHÉDRALE", mockOSMData);
      expect(results.length).toBeGreaterThan(0);
    });

    it("should return empty array for no matches", () => {
      const results = searchOSMFeatures("xyz123notfound", mockOSMData);
      expect(results.length).toBe(0);
    });

    it("should trim whitespace from search term", () => {
      const results = searchOSMFeatures("  kléber  ", mockOSMData);
      expect(results.length).toBeGreaterThan(0);
    });

    it("should search with contact housenumber", () => {
      const results = searchOSMFeatures("25 vosges", mockOSMData);
      expect(results.length).toBeGreaterThan(0);
    });

    it("should search partial street name", () => {
      const results = searchOSMFeatures("jean", mockOSMData);
      expect(results.length).toBeGreaterThan(0);
    });

    it("should fallback to street search when housenumber not found", () => {
      const results = searchOSMFeatures("999 mercière", mockOSMData);
      // Devrait trouver la rue même si le numéro ne correspond pas
      expect(results.length).toBeGreaterThan(0);
    });

    it("should search without housenumber and find street", () => {
      const mockData = {
        features: [
          {
            geometry: { type: "Point", coordinates: [7.75, 48.58] },
            properties: {
              name: "Boutique",
              "addr:street": "Rue de la Paix",
              "addr:housenumber": "15",
            },
          },
        ],
      };

      // Recherche avec numéro inexistant devrait quand même trouver la rue
      const results = searchOSMFeatures("999 paix", mockData);
      expect(results.length).toBe(1);
    });
  });

  describe("formatSearchResults", () => {
    it("should format results with housenumber and street", () => {
      const features = [
        {
          geometry: {
            type: "Point",
            coordinates: [7.75, 48.58],
          },
          properties: {
            name: "Maison Test",
            "addr:housenumber": "10",
            "addr:street": "Rue de Test",
          },
        },
      ];
      const results = formatSearchResults(features as any);
      expect(results).toHaveLength(1);
      expect(results[0].name).toBe("Maison Test (10 Rue de Test)");
      expect(results[0].address).toBe("10 Rue de Test");
      expect(results[0].lat).toBe(48.58);
      expect(results[0].lon).toBe(7.75);
    });

    it("should format results with street only", () => {
      const features = [
        {
          geometry: {
            type: "Point",
            coordinates: [7.76, 48.59],
          },
          properties: {
            "addr:street": "Avenue Test",
          },
        },
      ];
      const results = formatSearchResults(features as any);
      expect(results).toHaveLength(1);
      expect(results[0].name).toBe("Avenue Test");
      expect(results[0].address).toBe("Avenue Test");
    });

    it("should format results with name only", () => {
      const features = [
        {
          geometry: {
            type: "Point",
            coordinates: [7.77, 48.60],
          },
          properties: {
            name: "Place de la République",
          },
        },
      ];
      const results = formatSearchResults(features as any);
      expect(results).toHaveLength(1);
      expect(results[0].name).toBe("Place de la République");
      expect(results[0].address).toBe("");
    });

    it("should format results with housenumber matching street name", () => {
      const features = [
        {
          geometry: {
            type: "Point",
            coordinates: [7.78, 48.61],
          },
          properties: {
            name: "Rue Kléber",
            "addr:housenumber": "5",
            "addr:street": "Rue Kléber",
          },
        },
      ];
      const results = formatSearchResults(features as any);
      expect(results).toHaveLength(1);
      expect(results[0].name).toBe("5 Rue Kléber");
    });

    it("should use fallback name for empty results", () => {
      const features = [
        {
          geometry: {
            type: "Point",
            coordinates: [7.79, 48.62],
          },
          properties: {},
        },
      ];
      const results = formatSearchResults(features as any);
      expect(results).toHaveLength(1);
      expect(results[0].name).toBe("Résultat");
    });

    it("should format multiple results", () => {
      const features = [
        {
          geometry: {
            type: "Point",
            coordinates: [7.80, 48.63],
          },
          properties: {
            name: "Magasin A",
            "addr:housenumber": "12",
            "addr:street": "Rue Commerce",
          },
        },
        {
          geometry: {
            type: "Point",
            coordinates: [7.81, 48.64],
          },
          properties: {
            name: "Magasin B",
            "addr:housenumber": "14",
            "addr:street": "Rue Commerce",
          },
        },
      ];
      const results = formatSearchResults(features as any);
      expect(results).toHaveLength(2);
      expect(results[0].name).toBe("Magasin A (12 Rue Commerce)");
      expect(results[1].name).toBe("Magasin B (14 Rue Commerce)");
    });
  });
});

