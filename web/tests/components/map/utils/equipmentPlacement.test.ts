import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  clearTemporaryMarkers,
  getPlacementMessage,
} from "~/components/map/utils/equipmentPlacement";

// Mock des utilitaires
vi.mock("~/components/map/utils/buildingCollision", () => ({
  checkBuildingCollision: vi.fn(() =>
    Promise.resolve({
      hasCollision: false,
      buildingNames: [],
    })
  ),
}));

// Mock Leaflet
vi.mock("leaflet", () => {
  const mockMarker = {
    addTo: vi.fn().mockReturnThis(),
    options: {},
  };
  const mockPolyline = {
    addTo: vi.fn().mockReturnThis(),
    options: {},
  };
  return {
    default: {
      marker: vi.fn(() => mockMarker),
      divIcon: vi.fn(() => ({})),
      polyline: vi.fn(() => mockPolyline),
    },
  };
});

// Mock fetch global
global.fetch = vi.fn();
global.confirm = vi.fn(() => true);
global.alert = vi.fn();

describe("equipmentPlacement", () => {
  let mockMap: any;

  beforeEach(() => {
    vi.clearAllMocks();

    mockMap = {
      eachLayer: vi.fn((callback: (layer: any) => void) => {
        // Simuler qu'il n'y a pas de layers par défaut
      }),
      removeLayer: vi.fn(),
    };
  });

  describe("getPlacementMessage", () => {
    it("retourne le message de départ pour 0 point", () => {
      const message = getPlacementMessage(0);
      expect(message).toBe("📍 Cliquez pour placer le point de départ");
    });

    it("retourne le message pour angles possibles avec 1 point", () => {
      const message = getPlacementMessage(1);
      expect(message).toBe("📍 Cliquez pour ajouter des points (angles possibles)");
    });

    it("retourne le message avec compteur pour 2+ points", () => {
      const message = getPlacementMessage(2);
      expect(message).toBe("📍 Cliquez pour ajouter un point ou terminez (2 points)");
    });

    it("retourne le message avec compteur pour 5 points", () => {
      const message = getPlacementMessage(5);
      expect(message).toBe("📍 Cliquez pour ajouter un point ou terminez (5 points)");
    });
  });

  describe("clearTemporaryMarkers", () => {
    it("supprime tous les marqueurs et polylignes temporaires", () => {
      const tempMarker = { options: { className: "temp-equipment-marker" } };
      const tempLine = { options: { className: "temp-equipment-line" } };
      const normalMarker = { options: { className: "poi-marker" } };

      mockMap.eachLayer.mockImplementation((callback: (layer: any) => void) => {
        callback(tempMarker);
        callback(tempLine);
        callback(normalMarker);
      });

      clearTemporaryMarkers(mockMap);

      expect(mockMap.removeLayer).toHaveBeenCalledWith(tempMarker);
      expect(mockMap.removeLayer).toHaveBeenCalledWith(tempLine);
      expect(mockMap.removeLayer).not.toHaveBeenCalledWith(normalMarker);
    });

    it("gère une carte sans marqueurs temporaires", () => {
      mockMap.eachLayer.mockImplementation((callback: (layer: any) => void) => {
        callback({ options: { className: "poi-marker" } });
      });

      clearTemporaryMarkers(mockMap);

      expect(mockMap.removeLayer).not.toHaveBeenCalled();
    });

    it("ne fait rien si map est null", () => {
      clearTemporaryMarkers(null);
      expect(mockMap.removeLayer).not.toHaveBeenCalled();
    });
  });

  describe("calculatePolylineLength", () => {
    it("retourne 0 pour moins de 2 points", async () => {
      const { calculatePolylineLength } = await import("~/components/map/utils/equipmentPlacement");
      
      expect(calculatePolylineLength([])).toBe(0);
      expect(calculatePolylineLength([[7.7333, 48.5833]])).toBe(0);
    });

    it("calcule la longueur pour 2 points", async () => {
      const { calculatePolylineLength } = await import("~/components/map/utils/equipmentPlacement");
      
      const coords: [number, number][] = [
        [7.7333, 48.5833],
        [7.7343, 48.5843],
      ];

      const length = calculatePolylineLength(coords);
      expect(length).toBeGreaterThan(0);
    });

    it("calcule la longueur pour plusieurs segments", async () => {
      const { calculatePolylineLength } = await import("~/components/map/utils/equipmentPlacement");
      
      const coords: [number, number][] = [
        [7.7333, 48.5833],
        [7.7343, 48.5843],
        [7.7353, 48.5853],
      ];

      const length = calculatePolylineLength(coords);
      expect(length).toBeGreaterThan(0);
    });
  });

  describe("formatLength", () => {
    it("formate en centimètres pour moins de 1m", async () => {
      const { formatLength } = await import("~/components/map/utils/equipmentPlacement");
      
      expect(formatLength(0.5)).toBe("50 cm");
      expect(formatLength(0.95)).toBe("95 cm");
    });

    it("formate en mètres pour 1-999m", async () => {
      const { formatLength } = await import("~/components/map/utils/equipmentPlacement");
      
      expect(formatLength(5)).toBe("5 m");
      expect(formatLength(42.567)).toBe("42.6 m");
      expect(formatLength(999)).toBe("999 m");
    });

    it("formate en kilomètres pour 1000m+", async () => {
      const { formatLength } = await import("~/components/map/utils/equipmentPlacement");
      
      expect(formatLength(1000)).toBe("1 km");
      expect(formatLength(2500)).toBe("2.5 km");
      expect(formatLength(12345)).toBe("12.3 km");

      clearTemporaryMarkers(mockMap);

      expect(mockMap.removeLayer).not.toHaveBeenCalled();
    });

    it("ne fait rien si la carte est null", () => {
      expect(() => clearTemporaryMarkers(null)).not.toThrow();
    });
  });
});
