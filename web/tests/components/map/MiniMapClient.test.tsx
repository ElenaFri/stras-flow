import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { MiniMapClient } from "~/components/map/MiniMapClient";

// Mock Leaflet
const mockMap = {
  remove: vi.fn(),
  eachLayer: vi.fn(),
  removeLayer: vi.fn(),
  fitBounds: vi.fn(),
};

const mockPolygon = {
  getBounds: vi.fn(() => ({ _northEast: { lat: 48.6, lng: 7.8 }, _southWest: { lat: 48.5, lng: 7.7 } })),
  bindPopup: vi.fn(),
  addTo: vi.fn(function(this: any) { return this; }),
};

const mockPolyline = {
  getBounds: vi.fn(() => ({ _northEast: { lat: 48.6, lng: 7.8 }, _southWest: { lat: 48.5, lng: 7.7 } })),
  bindPopup: vi.fn(),
  addTo: vi.fn(function(this: any) { return this; }),
};

const mockMarker = {
  bindPopup: vi.fn(),
  addTo: vi.fn(function(this: any) { return this; }),
};

const mockFeatureGroup = vi.fn(() => ({
  getBounds: vi.fn(() => ({ _northEast: { lat: 48.6, lng: 7.8 }, _southWest: { lat: 48.5, lng: 7.7 } })),
}));

const mockLeaflet = {
  map: vi.fn(() => mockMap),
  tileLayer: vi.fn(() => ({
    addTo: vi.fn(),
  })),
  polygon: vi.fn(() => mockPolygon),
  polyline: vi.fn(() => mockPolyline),
  marker: vi.fn(() => mockMarker),
  divIcon: vi.fn(() => ({})),
  rectangle: vi.fn((bounds) => ({ bounds })),
  featureGroup: mockFeatureGroup,
  Polygon: class Polygon {},
  Polyline: class Polyline {},
  Marker: class Marker {},
};

vi.mock("leaflet/dist/leaflet.css", () => ({}));
vi.mock("leaflet", () => ({
  default: mockLeaflet,
}));

describe("MiniMapClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMap.eachLayer.mockImplementation((callback) => {});
  });

  it("should render map container", () => {
    const { container } = render(<MiniMapClient />);
    const mapDiv = container.querySelector("div");
    
    expect(mapDiv).toBeInTheDocument();
    expect(mapDiv).toHaveStyle({
      width: "100%",
      height: "100%",
      borderRadius: "8px",
    });
  });

  it("should initialize Leaflet map with correct options", async () => {
    render(<MiniMapClient />);

    await waitFor(() => {
      expect(mockLeaflet.map).toHaveBeenCalledWith(
        expect.any(HTMLDivElement),
        expect.objectContaining({
          center: [48.5734, 7.7521],
          zoom: 15,
          minZoom: 15,
          zoomControl: true,
          dragging: true,
          touchZoom: true,
          scrollWheelZoom: true,
          doubleClickZoom: true,
          boxZoom: true,
          keyboard: true,
        })
      );
    });
  });

  it("should add tile layer to map", async () => {
    render(<MiniMapClient />);

    await waitFor(() => {
      expect(mockLeaflet.tileLayer).toHaveBeenCalledWith(
        "/tiles/{z}/{x}/{y}.png",
        expect.objectContaining({
          attribution: "© OpenStreetMap contributors",
          minZoom: 15,
          maxZoom: 20,
        })
      );
    });
  });

  it("should draw polygon geometries", async () => {
    const eventGeometries = [
      {
        name: "Test Polygon",
        color: "#FF0000",
        coordinates: {
          type: "Polygon",
          coordinates: [
            [
              [7.75, 48.58],
              [7.76, 48.58],
              [7.76, 48.59],
              [7.75, 48.59],
              [7.75, 48.58],
            ],
          ],
        },
      },
    ];

    render(<MiniMapClient eventGeometries={eventGeometries} />);

    await waitFor(() => {
      expect(mockLeaflet.polygon).toHaveBeenCalledWith(
        expect.arrayContaining([
          [48.58, 7.75],
          [48.58, 7.76],
          [48.59, 7.76],
          [48.59, 7.75],
          [48.58, 7.75],
        ]),
        expect.objectContaining({
          color: "#FF0000",
          fillColor: "#FF0000",
          fillOpacity: 0.3,
          weight: 3,
        })
      );
    });
  });

  it("should draw polyline geometries", async () => {
    const eventGeometries = [
      {
        name: "Test Line",
        color: "#00FF00",
        coordinates: {
          type: "LineString",
          coordinates: [
            [7.75, 48.58],
            [7.76, 48.59],
          ],
        },
      },
    ];

    render(<MiniMapClient eventGeometries={eventGeometries} />);

    await waitFor(() => {
      expect(mockLeaflet.polyline).toHaveBeenCalledWith(
        expect.arrayContaining([
          [48.58, 7.75],
          [48.59, 7.76],
        ]),
        expect.objectContaining({
          color: "#00FF00",
          weight: 4,
        })
      );
    });
  });

  it("should handle geometries with default color", async () => {
    const eventGeometries = [
      {
        coordinates: {
          type: "Polygon",
          coordinates: [
            [
              [7.75, 48.58],
              [7.76, 48.58],
              [7.75, 48.58],
            ],
          ],
        },
      },
    ];

    render(<MiniMapClient eventGeometries={eventGeometries} />);

    await waitFor(() => {
      expect(mockLeaflet.polygon).toHaveBeenCalledWith(
        expect.any(Array),
        expect.objectContaining({
          color: "#8A33A6",
          fillColor: "#8A33A6",
        })
      );
    });
  });

  it("should bind popup with geometry name", async () => {
    const eventGeometries = [
      {
        name: "Important Zone",
        coordinates: {
          type: "Polygon",
          coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.75, 48.58]]],
        },
      },
    ];

    render(<MiniMapClient eventGeometries={eventGeometries} />);

    await waitFor(() => {
      expect(mockPolygon.bindPopup).toHaveBeenCalledWith("Important Zone");
    });
  });

  it("should fit map bounds to all geometries", async () => {
    const eventGeometries = [
      {
        coordinates: {
          type: "Polygon",
          coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.75, 48.58]]],
        },
      },
    ];

    render(<MiniMapClient eventGeometries={eventGeometries} />);

    await waitFor(() => {
      expect(mockMap.fitBounds).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          padding: [20, 20],
          minZoom: 15,
        })
      );
    });
  });

  it("should draw POI markers", async () => {
    const pois = [
      {
        lat: 48.58,
        lon: 7.75,
        name: "Test POI",
        comment: "Test comment",
      },
    ];

    render(<MiniMapClient pois={pois} />);

    await waitFor(() => {
      expect(mockLeaflet.marker).toHaveBeenCalledWith(
        [48.58, 7.75],
        expect.objectContaining({
          icon: expect.any(Object),
        })
      );
    });
  });

  it("should bind popup to POI markers with name and comment", async () => {
    const pois = [
      {
        lat: 48.58,
        lon: 7.75,
        name: "Test POI",
        comment: "Important location",
      },
    ];

    render(<MiniMapClient pois={pois} />);

    await waitFor(() => {
      expect(mockMarker.bindPopup).toHaveBeenCalledWith(
        "<strong>Test POI</strong><br/>Important location"
      );
    });
  });

  it("should bind popup to POI markers with only name", async () => {
    const pois = [
      {
        lat: 48.58,
        lon: 7.75,
        name: "Test POI",
      },
    ];

    render(<MiniMapClient pois={pois} />);

    await waitFor(() => {
      expect(mockMarker.bindPopup).toHaveBeenCalledWith("<strong>Test POI</strong>");
    });
  });

  it("should create custom POI icon", async () => {
    const pois = [{ lat: 48.58, lon: 7.75, name: "Test POI" }];

    render(<MiniMapClient pois={pois} />);

    await waitFor(() => {
      expect(mockLeaflet.divIcon).toHaveBeenCalledWith(
        expect.objectContaining({
          html: expect.stringContaining("background-color: rgba(138, 51, 166, 0.6)"),
          className: "",
          iconSize: [8, 8],
          iconAnchor: [4, 4],
        })
      );
    });
  });

  it("should not draw POIs without coordinates", async () => {
    const pois = [
      {
        name: "Invalid POI",
      },
    ];

    render(<MiniMapClient pois={pois} />);

    await waitFor(() => {
      expect(mockLeaflet.marker).not.toHaveBeenCalled();
    });
  });

  it("should handle string JSON coordinates", async () => {
    const eventGeometries = [
      {
        coordinates: JSON.stringify({
          type: "Polygon",
          coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.75, 48.58]]],
        }),
      },
    ];

    render(<MiniMapClient eventGeometries={eventGeometries} />);

    await waitFor(() => {
      expect(mockLeaflet.polygon).toHaveBeenCalled();
    });
  });

  it("should handle invalid geometry gracefully", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    
    const eventGeometries = [
      {
        coordinates: "invalid json",
      },
    ];

    render(<MiniMapClient eventGeometries={eventGeometries} />);

    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    consoleErrorSpy.mockRestore();
  });

  it("should remove previous layers when drawing new geometries", async () => {
    const { rerender } = render(
      <MiniMapClient eventGeometries={[]} />
    );

    await waitFor(() => {
      expect(mockLeaflet.map).toHaveBeenCalled();
    });

    const newGeometries = [
      {
        coordinates: {
          type: "Polygon",
          coordinates: [[[7.75, 48.58], [7.76, 48.58], [7.75, 48.58]]],
        },
      },
    ];

    rerender(<MiniMapClient eventGeometries={newGeometries} />);

    await waitFor(() => {
      expect(mockMap.eachLayer).toHaveBeenCalled();
    });
  });

  it("should cleanup map on unmount", async () => {
    const { unmount } = render(<MiniMapClient />);

    await waitFor(() => {
      expect(mockLeaflet.map).toHaveBeenCalled();
    });

    unmount();

    // Note: le cleanup se fait dans useEffect avec return
    // Le test vérifie que le composant se démonte sans erreur
  });

  it("should not initialize map twice", async () => {
    const { rerender } = render(<MiniMapClient />);

    await waitFor(() => {
      expect(mockLeaflet.map).toHaveBeenCalledTimes(1);
    });

    rerender(<MiniMapClient />);

    await waitFor(() => {
      expect(mockLeaflet.map).toHaveBeenCalledTimes(1);
    });
  });
});
