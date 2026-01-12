import { describe, it, expect, vi, beforeEach } from "vitest";
import { initializeMap } from "~/components/map/utils/mapInit";

// Mock Leaflet map instance
const mockMap = {
  setView: vi.fn().mockReturnThis(),
  addLayer: vi.fn().mockReturnThis(),
};

// Mock TileLayer instance
const mockTileLayer = {
  addTo: vi.fn().mockReturnThis(),
};

// Mock Zoom Control
const mockZoomControl = {
  addTo: vi.fn().mockReturnThis(),
};

// Mock LatLng
const mockLatLng = vi.fn((lat, lng) => ({ lat, lng }));

// Mock LatLngBounds
const mockLatLngBounds = vi.fn((sw, ne) => ({ sw, ne }));

// Mock Leaflet
const mockLeafletMap = vi.fn(() => mockMap);
const mockLeafletTileLayer = vi.fn(() => mockTileLayer);
const mockControlZoom = vi.fn(() => mockZoomControl);

vi.mock("leaflet", () => ({
  default: {
    map: mockLeafletMap,
    tileLayer: mockLeafletTileLayer,
    latLng: mockLatLng,
    latLngBounds: mockLatLngBounds,
    control: {
      zoom: mockControlZoom,
    },
  },
  map: mockLeafletMap,
  tileLayer: mockLeafletTileLayer,
  latLng: mockLatLng,
  latLngBounds: mockLatLngBounds,
  control: {
    zoom: mockControlZoom,
  },
}));

vi.mock("leaflet/dist/leaflet.css", () => ({}));

describe("mapInit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("initializeMap", () => {
    it("creates map with default id 'map'", async () => {
      await initializeMap();

      expect(mockLeafletMap).toHaveBeenCalledWith("map", expect.any(Object));
    });

    it("creates map with custom id when provided", async () => {
      await initializeMap("custom-map");

      expect(mockLeafletMap).toHaveBeenCalledWith(
        "custom-map",
        expect.any(Object)
      );
    });

    it("creates bounds with Strasbourg coordinates", async () => {
      await initializeMap();

      expect(mockLatLng).toHaveBeenCalledWith(48.494768, 7.569580); // Sud-Ouest
      expect(mockLatLng).toHaveBeenCalledWith(48.661943, 7.789307); // Nord-Est
      expect(mockLatLngBounds).toHaveBeenCalledWith(
        { lat: 48.494768, lng: 7.569580 },
        { lat: 48.661943, lng: 7.789307 }
      );
    });

    it("configures map with correct options", async () => {
      await initializeMap();

      const mapOptions = mockLeafletMap.mock.calls[0][1];

      expect(mapOptions.zoomControl).toBe(false);
      expect(mapOptions.maxBounds).toEqual({ sw: { lat: 48.494768, lng: 7.569580 }, ne: { lat: 48.661943, lng: 7.789307 } });
      expect(mapOptions.maxBoundsViscosity).toBe(1.0);
    });

    it("sets initial view to Strasbourg center", async () => {
      await initializeMap();

      expect(mockMap.setView).toHaveBeenCalledWith([48.5734, 7.7521], 15);
    });

    it("creates tile layer with correct URL pattern", async () => {
      await initializeMap();

      expect(mockLeafletTileLayer).toHaveBeenCalledWith(
        "/tiles/{z}/{x}/{y}.png",
        expect.any(Object)
      );
    });

    it("configures tile layer with zoom limits", async () => {
      await initializeMap();

      const tileOptions = mockLeafletTileLayer.mock.calls[0][1];

      expect(tileOptions.maxZoom).toBe(20);
      expect(tileOptions.minZoom).toBe(15);
    });

    it("configures tile layer with attribution", async () => {
      await initializeMap();

      const tileOptions = mockLeafletTileLayer.mock.calls[0][1];

      expect(tileOptions.attribution).toBe(
        "© OpenStreetMap contributors © CARTO"
      );
    });

    it("configures tile layer with performance options", async () => {
      await initializeMap();

      const tileOptions = mockLeafletTileLayer.mock.calls[0][1];

      expect(tileOptions.updateWhenIdle).toBe(false);
      expect(tileOptions.updateWhenZooming).toBe(false);
      expect(tileOptions.keepBuffer).toBe(2);
    });

    it("adds tile layer to map", async () => {
      await initializeMap();

      expect(mockTileLayer.addTo).toHaveBeenCalledWith(mockMap);
    });

    it("returns map instance", async () => {
      const result = await initializeMap();

      expect(result).toBe(mockMap);
    });

    it("initializes map in correct order", async () => {
      await initializeMap();

      const callOrder = [
        mockLatLng.mock.invocationCallOrder[0],
        mockLatLng.mock.invocationCallOrder[1],
        mockLatLngBounds.mock.invocationCallOrder[0],
        mockLeafletMap.mock.invocationCallOrder[0],
        mockMap.setView.mock.invocationCallOrder[0],
        mockLeafletTileLayer.mock.invocationCallOrder[0],
        mockTileLayer.addTo.mock.invocationCallOrder[0],
      ];

      // Verify calls happen in order
      for (let i = 1; i < callOrder.length; i++) {
        expect(callOrder[i]).toBeGreaterThan(callOrder[i - 1]);
      }
    });

    it("disables zoom control", async () => {
      await initializeMap();

      const mapOptions = mockLeafletMap.mock.calls[0][1];
      expect(mapOptions.zoomControl).toBe(false);
    });

    it("adds zoom control at bottom left position", async () => {
      await initializeMap();

      expect(mockControlZoom).toHaveBeenCalledWith({ position: 'bottomleft' });
      expect(mockZoomControl.addTo).toHaveBeenCalledWith(mockMap);
    });

    it("sets max bounds viscosity to prevent panning outside", async () => {
      await initializeMap();

      const mapOptions = mockLeafletMap.mock.calls[0][1];
      expect(mapOptions.maxBoundsViscosity).toBe(1.0);
    });
  });
});
