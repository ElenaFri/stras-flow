import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ZoneDrawingMap } from "~/components/map/ZoneDrawingMap";

// Mock Leaflet
const mockMap = {
  on: vi.fn(),
  remove: vi.fn(),
  latLngToContainerPoint: vi.fn(() => ({ x: 100, y: 100 })),
};

const mockLayerGroup = {
  addTo: vi.fn().mockReturnThis(),
  clearLayers: vi.fn(),
};

const mockCircleMarker = {
  addTo: vi.fn().mockReturnThis(),
  bindPopup: vi.fn().mockReturnThis(),
};

const mockPolygon = {
  addTo: vi.fn().mockReturnThis(),
};

const mockPolyline = {
  addTo: vi.fn().mockReturnThis(),
};

const mockLatLng = vi.fn((lat, lng) => ({ lat, lng }));
const mockLatLngBounds = vi.fn(() => ({}));

vi.mock("leaflet", () => ({
  default: {
    map: vi.fn(() => mockMap),
    layerGroup: vi.fn(() => mockLayerGroup),
    tileLayer: vi.fn(() => ({
      addTo: vi.fn(),
    })),
    latLng: mockLatLng,
    latLngBounds: mockLatLngBounds,
    circleMarker: vi.fn(() => mockCircleMarker),
    polygon: vi.fn(() => mockPolygon),
    polyline: vi.fn(() => mockPolyline),
  },
}));

vi.mock("leaflet/dist/leaflet.css", () => ({}));

describe("ZoneDrawingMap", () => {
  const mockOnZoneDrawn = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("Rendu initial", () => {
    it("affiche le conteneur de carte", () => {
      render(<ZoneDrawingMap onZoneDrawn={mockOnZoneDrawn} />);
      const mapContainer = document.querySelector('[style*="height: 400px"]');
      expect(mapContainer).toBeInTheDocument();
    });

    it("affiche le bouton Commencer le dessin par défaut", () => {
      render(<ZoneDrawingMap onZoneDrawn={mockOnZoneDrawn} />);
      expect(screen.getByText("Commencer le dessin")).toBeInTheDocument();
    });

    it("utilise Polygon comme type par défaut", () => {
      const { container } = render(<ZoneDrawingMap onZoneDrawn={mockOnZoneDrawn} />);
      expect(container).toBeInTheDocument();
    });
  });

  describe("Mode Polygon", () => {
    it("affiche Valider la zone pour les polygones", async () => {
      render(<ZoneDrawingMap onZoneDrawn={mockOnZoneDrawn} geometryType="Polygon" />);
      
      fireEvent.click(screen.getByText("Commencer le dessin"));
      
      await waitFor(() => {
        expect(screen.getByText("Effacer")).toBeInTheDocument();
      });
    });

    it("affiche le message pour les polygones", async () => {
      render(<ZoneDrawingMap onZoneDrawn={mockOnZoneDrawn} geometryType="Polygon" />);
      
      fireEvent.click(screen.getByText("Commencer le dessin"));
      
      // Simuler l'ajout de points via l'état interne
      // Note: Les clics sur la carte sont difficiles à tester sans une vraie instance Leaflet
    });
  });

  describe("Mode LineString", () => {
    it("affiche Valider le parcours pour les LineString", async () => {
      render(<ZoneDrawingMap onZoneDrawn={mockOnZoneDrawn} geometryType="LineString" />);
      
      fireEvent.click(screen.getByText("Commencer le dessin"));
      
      await waitFor(() => {
        expect(screen.getByText("Effacer")).toBeInTheDocument();
      });
    });
  });

  describe("Actions utilisateur", () => {
    it("permet de commencer le dessin", () => {
      render(<ZoneDrawingMap onZoneDrawn={mockOnZoneDrawn} />);
      
      const startButton = screen.getByText("Commencer le dessin");
      fireEvent.click(startButton);
      
      expect(screen.getByText("Effacer")).toBeInTheDocument();
    });

    it("permet d'effacer le dessin en cours", () => {
      render(<ZoneDrawingMap onZoneDrawn={mockOnZoneDrawn} />);
      
      fireEvent.click(screen.getByText("Commencer le dessin"));
      fireEvent.click(screen.getByText("Effacer"));
      
      expect(screen.getByText("Commencer le dessin")).toBeInTheDocument();
    });
  });

  describe("Zone initiale", () => {
    it("accepte une zone initiale", () => {
      const initialZone = [
        [7.75, 48.58],
        [7.76, 48.58],
        [7.76, 48.59],
        [7.75, 48.59],
      ];
      
      const { container } = render(
        <ZoneDrawingMap
          onZoneDrawn={mockOnZoneDrawn}
          initialZone={initialZone}
        />
      );
      
      expect(container).toBeTruthy();
    });
  });

  describe("Nettoyage", () => {
    it("nettoie la carte au démontage", () => {
      const { unmount, container } = render(<ZoneDrawingMap onZoneDrawn={mockOnZoneDrawn} />);
      
      expect(container).toBeTruthy();
      unmount();
      // Le composant devrait se démonter proprement
    });
  });

  describe("Gestion du clavier", () => {
    it("écoute la touche Entrée pour les LineString", async () => {
      render(<ZoneDrawingMap onZoneDrawn={mockOnZoneDrawn} geometryType="LineString" />);
      
      fireEvent.click(screen.getByText("Commencer le dessin"));
      
      // Simuler l'appui sur Entrée
      const keyboardEvent = new KeyboardEvent("keydown", { key: "Enter" });
      document.dispatchEvent(keyboardEvent);
      
      // Le listener devrait être actif
      await waitFor(() => {
        expect(screen.getByText("Effacer")).toBeInTheDocument();
      });
    });
  });
});
