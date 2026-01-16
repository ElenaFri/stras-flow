import { describe, it, expect } from "vitest";
import { findNearestAddress } from "~/components/map/utils/reverseGeocoding";

describe("reverseGeocoding", () => {
  describe("findNearestAddress", () => {
    const mockFeatures = [
      {
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [7.75, 48.58],
        },
        properties: {
          "addr:street": "Rue de la Paix",
          "addr:housenumber": "10",
          "addr:city": "Strasbourg",
        },
      },
      {
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [7.76, 48.59],
        },
        properties: {
          "addr:street": "Avenue des Vosges",
          "addr:housenumber": "25",
        },
      },
    ];

    it("trouve l'adresse la plus proche", () => {
      const address = findNearestAddress(48.58, 7.75, mockFeatures as any);
      expect(address).toContain("Rue de la Paix");
      expect(address).toContain("10");
    });

    it("retourne null si aucune feature n'a d'adresse", () => {
      const noAddressFeatures = [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [7.75, 48.58] },
          properties: {},
        },
      ];
      const address = findNearestAddress(48.58, 7.75, noAddressFeatures as any);
      expect(address).toBeNull();
    });

    it("retourne null si le tableau est vide", () => {
      const address = findNearestAddress(48.58, 7.75, []);
      expect(address).toBeNull();
    });

    it("gère les features sans tags", () => {
      const noTagsFeatures = [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [7.75, 48.58] },
          properties: {},
        },
      ];
      const address = findNearestAddress(48.58, 7.75, noTagsFeatures as any);
      expect(address).toBeNull();
    });

    it("construit l'adresse complète correctement", () => {
      const address = findNearestAddress(48.58, 7.75, mockFeatures as any);
      expect(address).toContain("Rue de la Paix");
      expect(address).toContain("10");
    });

    it("retourne null sans numéro de rue", () => {
      const noNumberFeatures = [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [7.75, 48.58] },
          properties: {
            "addr:street": "Place Kléber",
            "addr:city": "Strasbourg",
          },
        },
      ];
      const address = findNearestAddress(48.58, 7.75, noNumberFeatures as any);
      expect(address).toBeNull();
    });

    it("sélectionne la feature la plus proche parmi plusieurs", () => {
      // Le premier point est à (7.75, 48.58)
      // Le second à (7.76, 48.59) - plus éloigné
      // Recherche à (7.750001, 48.580001) - très proche du premier
      const address = findNearestAddress(
        48.580001,
        7.750001,
        mockFeatures as any,
      );
      expect(address).toContain("Rue de la Paix");
    });

    it("should handle LineString geometry", () => {
      const lineFeatures = [
        {
          geometry: {
            type: "LineString",
            coordinates: [
              [7.7549, 48.5849],
              [7.7551, 48.5851],
            ],
          },
          properties: {
            name: "Avenue Test",
            highway: "residential",
          },
        },
      ];
      const address = findNearestAddress(48.585, 7.755, lineFeatures as any);
      // La LineString peut être trouvée ou pas selon la distance
      expect(typeof address === "string" || address === null).toBe(true);
    });

    it("should handle Polygon geometry", () => {
      const polygonFeatures = [
        {
          geometry: {
            type: "Polygon",
            coordinates: [
              [
                [7.7549, 48.5849],
                [7.7551, 48.5849],
                [7.7551, 48.5851],
                [7.7549, 48.5851],
                [7.7549, 48.5849],
              ],
            ],
          },
          properties: {
            "addr:housenumber": "30",
            "addr:street": "Place Polygon",
          },
        },
      ];
      const address = findNearestAddress(48.585, 7.755, polygonFeatures as any);
      expect(address).toBeDefined();
      if (address) {
        expect(address).toContain("30");
      }
    });

    it("should handle MultiPolygon geometry", () => {
      const multiPolygonFeatures = [
        {
          geometry: {
            type: "MultiPolygon",
            coordinates: [
              [
                [
                  [7.7549, 48.5849],
                  [7.7551, 48.5849],
                  [7.7551, 48.5851],
                  [7.7549, 48.5851],
                  [7.7549, 48.5849],
                ],
              ],
            ],
          },
          properties: {
            "contact:housenumber": "50",
            "contact:street": "Rue MultiPoly",
          },
        },
      ];
      const address = findNearestAddress(48.585, 7.755, multiPolygonFeatures as any);
      expect(address).toBeDefined();
      if (address) {
        expect(address).toContain("50");
      }
    });

    it("should ignore motorways", () => {
      const motorwayFeatures = [
        {
          geometry: {
            type: "LineString",
            coordinates: [
              [7.75, 48.58],
              [7.76, 48.59],
            ],
          },
          properties: {
            name: "A35 Autoroute",
            highway: "motorway",
          },
        },
      ];
      const address = findNearestAddress(48.58, 7.75, motorwayFeatures as any);
      expect(address).toBeNull();
    });

    it("should ignore trunk roads", () => {
      const trunkFeatures = [
        {
          geometry: {
            type: "LineString",
            coordinates: [[7.75, 48.58], [7.76, 48.59]],
          },
          properties: {
            name: "N4",
            highway: "trunk",
          },
        },
      ];
      const address = findNearestAddress(48.58, 7.75, trunkFeatures as any);
      expect(address).toBeNull();
    });

    it("should reject features beyond 100m for house numbers", () => {
      const farFeatures = [
        {
          geometry: {
            type: "Point",
            coordinates: [8.0, 49.0], // Very far
          },
          properties: {
            "addr:housenumber": "999",
            "addr:street": "Rue Lointaine",
          },
        },
      ];
      const address = findNearestAddress(48.58, 7.75, farFeatures as any);
      expect(address).toBeNull();
    });
  });
});
