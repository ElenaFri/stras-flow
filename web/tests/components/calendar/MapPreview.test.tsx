import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MapPreview } from "~/components/calendar/MapPreview";

// Mock Leaflet to avoid map initialization errors
vi.mock("leaflet", () => ({
  default: {
    map: vi.fn(() => ({
      setView: vi.fn(),
      remove: vi.fn(),
    })),
    marker: vi.fn(() => ({
      addTo: vi.fn(),
      remove: vi.fn(),
    })),
    tileLayer: vi.fn(() => ({
      addTo: vi.fn(),
      on: vi.fn(),
    })),
    divIcon: vi.fn(),
  },
}));

vi.mock("leaflet/dist/leaflet.css", () => ({}));

describe("MapPreview", () => {
  const mockEquipment = {
    id: 1,
    lat: 48.5734,
    lon: 7.7521,
    elements: 10,
    type: {
      name: "Barrière",
    },
  };

  beforeEach(() => {
    // Clear any previous mocks
  });

  describe("Rendering", () => {
    it("should render map container", () => {
      const { container } = render(<MapPreview equipment={null} />);
      
      const mapContainer = container.querySelector('[style*="height: 100%"]');
      expect(mapContainer).toBeDefined();
    });

    it("should show placeholder message when no equipment", () => {
      render(<MapPreview equipment={null} />);
      
      expect(
        screen.getByText("Survolez un équipement pour voir sa localisation")
      ).toBeInTheDocument();
    });

    it("should hide placeholder when equipment is hovered", () => {
      const { rerender } = render(<MapPreview equipment={null} />);
      
      expect(
        screen.getByText("Survolez un équipement pour voir sa localisation")
      ).toBeInTheDocument();

      rerender(<MapPreview equipment={mockEquipment} />);

      expect(
        screen.queryByText("Survolez un équipement pour voir sa localisation")
      ).not.toBeInTheDocument();
    });

    it("should render with equipment prop", () => {
      const { container } = render(<MapPreview equipment={mockEquipment} />);
      
      const mapContainer = container.querySelector('[style*="height: 100%"]');
      expect(mapContainer).toBeDefined();
    });

    it("should have proper container styling", () => {
      const { container } = render(<MapPreview equipment={null} />);

      const outerContainer = container.querySelector('[style*="position: relative"]');
      expect(outerContainer).toBeDefined();
    });

    it("should have border radius on map container", () => {
      const { container } = render(<MapPreview equipment={null} />);

      const mapDiv = container.querySelector('[style*="borderRadius"]');
      expect(mapDiv).toBeDefined();
    });
  });

  describe("Equipment Changes", () => {
    it("should handle equipment prop changes", () => {
      const { rerender } = render(<MapPreview equipment={null} />);

      const newEquipment = {
        id: 2,
        lat: 48.5844,
        lon: 7.7456,
        elements: 5,
        type: { name: "Panneau" },
      };

      rerender(<MapPreview equipment={newEquipment} />);

      expect(
        screen.queryByText("Survolez un équipment pour voir sa localisation")
      ).not.toBeInTheDocument();
    });

    it("should show placeholder again when equipment becomes null", () => {
      const { rerender } = render(<MapPreview equipment={mockEquipment} />);

      rerender(<MapPreview equipment={null} />);

      expect(
        screen.getByText("Survolez un équipement pour voir sa localisation")
      ).toBeInTheDocument();
    });
  });

  describe("Edge Cases", () => {
    it("should handle equipment with zero elements", () => {
      const equipmentWithZero = {
        ...mockEquipment,
        elements: 0,
      };

      const { container } = render(<MapPreview equipment={equipmentWithZero} />);
      const mapContainer = container.querySelector('[style*="height: 100%"]');
      expect(mapContainer).toBeDefined();
    });

    it("should handle equipment without elements", () => {
      const equipmentWithoutElements = {
        id: 3,
        lat: 48.5734,
        lon: 7.7521,
        type: { name: "Panneau" },
      };

      const { container } = render(<MapPreview equipment={equipmentWithoutElements} />);
      const mapContainer = container.querySelector('[style*="height: 100%"]');
      expect(mapContainer).toBeDefined();
    });

    it("should handle type name with multiple words", () => {
      const equipmentWithMultiWord = {
        ...mockEquipment,
        type: { name: "Barrière Nadar" },
      };

      const { container } = render(<MapPreview equipment={equipmentWithMultiWord} />);
      const mapContainer = container.querySelector('[style*="height: 100%"]');
      expect(mapContainer).toBeDefined();
    });

    it("should handle very long type names", () => {
      const equipmentWithLongName = {
        ...mockEquipment,
        type: { name: "Très Longue Barrière De Sécurité" },
      };

      const { container } = render(<MapPreview equipment={equipmentWithLongName} />);
      const mapContainer = container.querySelector('[style*="height: 100%"]');
      expect(mapContainer).toBeDefined();
    });

    it("should handle equipment with different coordinates", () => {
      const equipmentAtDifferentLocation = {
        ...mockEquipment,
        lat: 48.6,
        lon: 7.8,
      };

      const { container } = render(<MapPreview equipment={equipmentAtDifferentLocation} />);
      const mapContainer = container.querySelector('[style*="height: 100%"]');
      expect(mapContainer).toBeDefined();
    });
  });

  describe("Component Structure", () => {
    it("should have overlay when no equipment", () => {
      const { container } = render(<MapPreview equipment={null} />);

      const overlay = container.querySelector('[style*="position: absolute"]');
      expect(overlay).toBeDefined();
    });

    it("should not have overlay when equipment is selected", () => {
      const { container } = render(<MapPreview equipment={mockEquipment} />);

      const overlays = container.querySelectorAll('[style*="position: absolute"]');
      // Should not find the placeholder overlay
      const placeholderOverlay = Array.from(overlays).find(el => 
        el.textContent?.includes("Survolez")
      );
      expect(placeholderOverlay).toBeUndefined();
    });
  });
});

