import { describe, it, expect, vi, beforeEach, Mock } from "vitest";
import { addProjectPerimeters } from "~/components/map/utils/perimeterManager";

// Mock bounds
const mockBounds = {
  isValid: vi.fn().mockReturnValue(true),
  extend: vi.fn().mockReturnThis(),
};

// Mock geoJSON layer
const mockGeoJSONLayer = {
  addTo: vi.fn().mockReturnThis(),
  bindTooltip: vi.fn().mockReturnThis(),
  on: vi.fn().mockReturnThis(),
  getBounds: vi.fn().mockReturnValue(mockBounds),
  _path: { style: {} },
};

// Mock Leaflet
const mockLeafletGeoJSON = vi.fn(() => mockGeoJSONLayer);
const mockLeafletDomEvent = {
  stopPropagation: vi.fn(),
};

vi.mock("leaflet", () => ({
  default: {
    geoJSON: mockLeafletGeoJSON,
    DomEvent: mockLeafletDomEvent,
  },
  geoJSON: mockLeafletGeoJSON,
  DomEvent: mockLeafletDomEvent,
}));

describe("perimeterManager", () => {
  let mockMap: any;
  let mockLayer: any;
  let mockNavigate: Mock;
  let searchParams: URLSearchParams;

  beforeEach(async () => {
    // Reset mocks
    vi.clearAllMocks();
    mockBounds.isValid.mockReturnValue(true);
    mockGeoJSONLayer.getBounds.mockReturnValue(mockBounds);

    // Mock map
    mockMap = {
      eachLayer: vi.fn(),
      removeLayer: vi.fn(),
      fitBounds: vi.fn(),
    };

    // Mock layer
    mockLayer = {
      options: { className: "project-geometry" },
    };

    // Mock navigate
    mockNavigate = vi.fn();

    // Search params
    searchParams = new URLSearchParams();
  });

  describe("addProjectPerimeters", () => {
    it("removes existing project geometries before adding new ones", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [] },
          eventId: 1,
        },
      ];

      mockMap.eachLayer.mockImplementation((callback: any) => {
        callback(mockLayer);
      });

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 1,
        searchParams,
        navigate: mockNavigate,
      });

      expect(mockMap.eachLayer).toHaveBeenCalled();
      expect(mockMap.removeLayer).toHaveBeenCalledWith(mockLayer);
    });

    it("does not remove layers without project-geometry className", async () => {
      const nonProjectLayer = {
        options: { className: "other-layer" },
      };

      mockMap.eachLayer.mockImplementation((callback: any) => {
        callback(nonProjectLayer);
      });

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: [],
        selectedEventId: null,
        searchParams,
        navigate: mockNavigate,
      });

      expect(mockMap.removeLayer).not.toHaveBeenCalled();
    });

    it("stops early when no perimeters are provided", async () => {
      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: [],
        selectedEventId: null,
        searchParams,
        navigate: mockNavigate,
      });

      expect(mockLeafletGeoJSON).not.toHaveBeenCalled();
    });

    it("stops early when perimeters array is undefined", async () => {
      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: undefined as any,
        selectedEventId: null,
        searchParams,
        navigate: mockNavigate,
      });

      expect(mockLeafletGeoJSON).not.toHaveBeenCalled();
    });

    it("creates geoJSON layer for each perimeter with coordinates", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 1,
          color: "#FF0000",
          name: "Zone A",
        },
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 2,
          color: "#00FF00",
          name: "Zone B",
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 1,
        searchParams,
        navigate: mockNavigate,
      });

      expect(mockLeafletGeoJSON).toHaveBeenCalledTimes(2);
      expect(mockGeoJSONLayer.addTo).toHaveBeenCalledTimes(2);
    });

    it("applies selected styling when perimeter matches selectedEventId", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 123,
          color: "#FF0000",
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 123,
        searchParams,
        navigate: mockNavigate,
      });

      const geoJSONCall = mockLeafletGeoJSON.mock.calls[0];
      const style = geoJSONCall[1].style;

      expect(style.weight).toBe(4); // Selected weight
      expect(style.opacity).toBe(1); // Selected opacity
      expect(style.fillOpacity).toBe(0.3); // Selected fill opacity
    });

    it("applies unselected styling when perimeter does not match selectedEventId", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 123,
          color: "#FF0000",
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 999,
        searchParams,
        navigate: mockNavigate,
      });

      const geoJSONCall = mockLeafletGeoJSON.mock.calls[0];
      const style = geoJSONCall[1].style;

      expect(style.weight).toBe(2); // Unselected weight
      expect(style.opacity).toBe(0.6); // Unselected opacity
      expect(style.fillOpacity).toBe(0.15); // Unselected fill opacity
    });

    it("uses perimeter color when provided", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 1,
          color: "#ABCDEF",
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 1,
        searchParams,
        navigate: mockNavigate,
      });

      const geoJSONCall = mockLeafletGeoJSON.mock.calls[0];
      const style = geoJSONCall[1].style;

      expect(style.color).toBe("#ABCDEF");
      expect(style.fillColor).toBe("#ABCDEF");
    });

    it("uses default green color when perimeter has no color", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 1,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 1,
        searchParams,
        navigate: mockNavigate,
      });

      const geoJSONCall = mockLeafletGeoJSON.mock.calls[0];
      const style = geoJSONCall[1].style;

      expect(style.color).toBe("#58A84C");
      expect(style.fillColor).toBe("#58A84C");
    });

    it("binds tooltip with perimeter name when name is provided", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 1,
          name: "Zone de test",
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 1,
        searchParams,
        navigate: mockNavigate,
      });

      expect(mockGeoJSONLayer.bindTooltip).toHaveBeenCalledWith(
        "Zone de test",
        {
          permanent: false,
          direction: "center",
          className: "zone-tooltip",
        }
      );
    });

    it("does not bind tooltip when perimeter has no name", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 1,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 1,
        searchParams,
        navigate: mockNavigate,
      });

      expect(mockGeoJSONLayer.bindTooltip).not.toHaveBeenCalled();
    });

    it("makes layer interactive when not in placement mode", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 1,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 1,
        searchParams,
        navigate: mockNavigate,
      });

      const geoJSONCall = mockLeafletGeoJSON.mock.calls[0];
      expect(geoJSONCall[1].interactive).toBe(true);
    });

    it("makes layer non-interactive in placement mode", async () => {
      searchParams.set("mode", "placement");

      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 1,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 1,
        searchParams,
        navigate: mockNavigate,
      });

      const geoJSONCall = mockLeafletGeoJSON.mock.calls[0];
      expect(geoJSONCall[1].interactive).toBe(false);
    });

    it("makes layer non-interactive in equipmentPlacement mode", async () => {
      searchParams.set("mode", "equipmentPlacement");

      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 1,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 1,
        searchParams,
        navigate: mockNavigate,
      });

      const geoJSONCall = mockLeafletGeoJSON.mock.calls[0];
      expect(geoJSONCall[1].interactive).toBe(false);
    });

    it("registers click handler when perimeter has eventId and not in placement mode", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 123,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 123,
        searchParams,
        navigate: mockNavigate,
      });

      expect(mockGeoJSONLayer.on).toHaveBeenCalledWith(
        "click",
        expect.any(Function)
      );
    });

    it("navigates to event page when perimeter is clicked", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 456,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 456,
        searchParams,
        navigate: mockNavigate,
      });

      const clickHandler = mockGeoJSONLayer.on.mock.calls.find(
        (call) => call[0] === "click"
      )[1];

      const mockEvent = {
        originalEvent: {
          stopPropagation: vi.fn(),
        },
      };

      clickHandler(mockEvent);

      expect(mockEvent.originalEvent.stopPropagation).toHaveBeenCalled();
      expect(mockLeafletDomEvent.stopPropagation).toHaveBeenCalledWith(
        mockEvent
      );
      expect(mockNavigate).toHaveBeenCalledWith("/map/events/456");
    });

    it("does not register click handler in placement mode", async () => {
      searchParams.set("mode", "placement");

      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 123,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 123,
        searchParams,
        navigate: mockNavigate,
      });

      const clickCalls = mockGeoJSONLayer.on.mock.calls.filter(
        (call) => call[0] === "click"
      );
      expect(clickCalls.length).toBe(0);
    });

    it("registers mouseover handler to show pointer cursor", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 123,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 123,
        searchParams,
        navigate: mockNavigate,
      });

      const mouseoverHandler = mockGeoJSONLayer.on.mock.calls.find(
        (call) => call[0] === "mouseover"
      )[1];

      const mockEvent = {
        target: mockGeoJSONLayer,
      };

      mouseoverHandler(mockEvent);

      expect(mockGeoJSONLayer._path.style.cursor).toBe("pointer");
    });

    it("registers mouseout handler to reset cursor", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 123,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 123,
        searchParams,
        navigate: mockNavigate,
      });

      mockGeoJSONLayer._path.style.cursor = "pointer";

      const mouseoutHandler = mockGeoJSONLayer.on.mock.calls.find(
        (call) => call[0] === "mouseout"
      )[1];

      const mockEvent = {
        target: mockGeoJSONLayer,
      };

      mouseoutHandler(mockEvent);

      expect(mockGeoJSONLayer._path.style.cursor).toBe("");
    });

    it("fits map bounds when selectedEventId is provided and bounds are valid", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 123,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 123,
        searchParams,
        navigate: mockNavigate,
      });

      expect(mockMap.fitBounds).toHaveBeenCalledWith(expect.anything(), {
        padding: [50, 50],
      });
    });

    it("does not fit bounds when no selectedEventId is provided", async () => {
      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 123,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: null,
        searchParams,
        navigate: mockNavigate,
      });

      // Perimeter should still be created
      expect(mockLeafletGeoJSON).toHaveBeenCalled();
      // But bounds should NOT be fitted
      expect(mockMap.fitBounds).not.toHaveBeenCalled();
    });

    it("skips perimeters without coordinates", async () => {
      const perimeters = [
        {
          eventId: 1,
          name: "Zone sans coords",
        },
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 2,
          name: "Zone avec coords",
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 1,
        searchParams,
        navigate: mockNavigate,
      });

      // Only one perimeter should be added (the one with coordinates)
      expect(mockLeafletGeoJSON).toHaveBeenCalledTimes(1);
    });

    it("skips perimeters without coordinates.type", async () => {
      const perimeters = [
        {
          coordinates: {},
          eventId: 1,
        },
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 2,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 1,
        searchParams,
        navigate: mockNavigate,
      });

      expect(mockLeafletGeoJSON).toHaveBeenCalledTimes(1);
    });

    it("handles invalid bounds gracefully", async () => {
      const invalidBounds = {
        isValid: vi.fn().mockReturnValue(false),
      };

      mockGeoJSONLayer.getBounds.mockReturnValue(invalidBounds);

      const perimeters = [
        {
          coordinates: { type: "Polygon", coordinates: [[[]]] },
          eventId: 123,
        },
      ];

      await addProjectPerimeters({
        map: mockMap,
        eventPerimeters: perimeters,
        selectedEventId: 123,
        searchParams,
        navigate: mockNavigate,
      });

      expect(mockMap.fitBounds).not.toHaveBeenCalled();
    });
  });
});
