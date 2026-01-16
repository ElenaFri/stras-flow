import { describe, it, expect, vi, beforeEach } from "vitest";
import { makePolylineEditable, removeVertexMarkers } from "~/components/map/utils/polylineEditor";

const mockCircleMarker = {
  addTo: vi.fn().mockReturnThis(),
  on: vi.fn().mockReturnThis(),
  setStyle: vi.fn(),
  setLatLng: vi.fn(),
  getLatLng: vi.fn(() => ({ lat: 48.5839, lng: 7.7455 })),
  _path: { style: {} },
};

const mockCircleMarkerConstructor = vi.fn(() => mockCircleMarker);

// Mock Leaflet
vi.mock("leaflet", () => ({
  default: {
    circleMarker: mockCircleMarkerConstructor,
  },
  circleMarker: mockCircleMarkerConstructor,
}));

describe("polylineEditor", () => {
  let mockMap: any;
  let mockPolyline: any;
  let mockEquipment: any;

  beforeEach(() => {
    vi.clearAllMocks();

    mockMap = {
      addLayer: vi.fn(),
      removeLayer: vi.fn(),
      dragging: {
        enable: vi.fn(),
        disable: vi.fn(),
      },
      on: vi.fn(),
      off: vi.fn(),
      getZoom: vi.fn(() => 18), // Mock avec un zoom suffisant (>=16)
    };

    mockPolyline = {
      getLatLngs: vi.fn(() => [
        { lat: 48.5839, lng: 7.7455 },
        { lat: 48.5840, lng: 7.7456 },
        { lat: 48.5841, lng: 7.7457 },
      ]),
      setLatLngs: vi.fn(),
    };

    mockEquipment = {
      id: 1,
      typeId: 1,
      poiId: 1,
      elements: 10,
      elementLength: 2.5,
      lat: "48.5839",
      lon: "7.7455",
      geometry: {
        type: "LineString",
        coordinates: [
          [7.7455, 48.5839],
          [7.7456, 48.5840],
          [7.7457, 48.5841],
        ],
      },
    };
  });

  describe("makePolylineEditable", () => {
    beforeEach(() => {
      mockCircleMarkerConstructor.mockClear();
      mockCircleMarker.addTo.mockClear();
      mockCircleMarker.on.mockClear();
      mockCircleMarker.setStyle.mockClear();
    });

    it("crée des marqueurs de vertex pour chaque point de la polyligne", async () => {
      const onVertexDragEnd = vi.fn();

      const markers = await makePolylineEditable(mockPolyline, mockEquipment, mockMap, {
        onVertexDragEnd,
      });

      expect(markers).toHaveLength(3); // 3 points dans la polyligne
      expect(mockCircleMarkerConstructor).toHaveBeenCalledTimes(3);
    });

    it("configure les marqueurs avec les bonnes options de style", async () => {
      const onVertexDragEnd = vi.fn();

      await makePolylineEditable(mockPolyline, mockEquipment, mockMap, {
        onVertexDragEnd,
      });

      expect(mockCircleMarkerConstructor).toHaveBeenCalledWith(
        expect.any(Object),
        expect.objectContaining({
          radius: 6,
          color: "#8A33A6",
          fillColor: "#FFFFFF",
          fillOpacity: 1,
          weight: 2,
          interactive: true,
        })
      );
    });

    it("attache les événements mousedown, mouseover et mouseout aux marqueurs", async () => {
      const onVertexDragEnd = vi.fn();
      const markers = await makePolylineEditable(mockPolyline, mockEquipment, mockMap, {
        onVertexDragEnd,
      });

      markers.forEach((marker) => {
        expect(marker.on).toHaveBeenCalledWith("mousedown", expect.any(Function));
        expect(marker.on).toHaveBeenCalledWith("mouseover", expect.any(Function));
        expect(marker.on).toHaveBeenCalledWith("mouseout", expect.any(Function));
      });
    });

    it("ajoute les marqueurs à la carte", async () => {
      const onVertexDragEnd = vi.fn();
      const markers = await makePolylineEditable(mockPolyline, mockEquipment, mockMap, {
        onVertexDragEnd,
      });

      markers.forEach((marker) => {
        expect(marker.addTo).toHaveBeenCalledWith(mockMap);
      });
    });

    it("retourne un tableau de marqueurs", async () => {
      const onVertexDragEnd = vi.fn();
      const markers = await makePolylineEditable(mockPolyline, mockEquipment, mockMap, {
        onVertexDragEnd,
      });

      expect(Array.isArray(markers)).toBe(true);
      expect(markers.length).toBeGreaterThan(0);
    });
  });

  describe("removeVertexMarkers", () => {
    it("supprime tous les marqueurs de la carte", async () => {
      const onVertexDragEnd = vi.fn();
      const markers = await makePolylineEditable(mockPolyline, mockEquipment, mockMap, {
        onVertexDragEnd,
      });

      removeVertexMarkers(markers, mockMap);

      expect(mockMap.removeLayer).toHaveBeenCalledTimes(3);
      markers.forEach((marker) => {
        expect(mockMap.removeLayer).toHaveBeenCalledWith(marker);
      });
    });

    it("gère un tableau vide de marqueurs", () => {
      expect(() => removeVertexMarkers([], mockMap)).not.toThrow();
      expect(mockMap.removeLayer).not.toHaveBeenCalled();
    });

    it("ne plante pas si un marqueur est null", () => {
      const markers = [null, null];
      
      expect(() => removeVertexMarkers(markers as any, mockMap)).not.toThrow();
    });
  });

  describe("Interaction drag & drop", () => {
    it("désactive le drag de la carte lors du mousedown sur un vertex", async () => {
      const onVertexDragEnd = vi.fn();
      const markers = await makePolylineEditable(mockPolyline, mockEquipment, mockMap, {
        onVertexDragEnd,
      });

      const marker = markers[0];
      const mousedownHandler = (marker.on as any).mock.calls.find(
        (call: any) => call[0] === "mousedown"
      )?.[1];

      expect(mousedownHandler).toBeDefined();
      
      // Simuler le mousedown
      if (mousedownHandler) {
        mousedownHandler({
          originalEvent: { stopPropagation: vi.fn(), preventDefault: vi.fn() },
        });
        
        expect(mockMap.dragging.disable).toHaveBeenCalled();
      }
    });

    it("change le style du marqueur pendant le drag", async () => {
      const onVertexDragEnd = vi.fn();
      const markers = await makePolylineEditable(mockPolyline, mockEquipment, mockMap, {
        onVertexDragEnd,
      });

      const marker = markers[0];
      const mousedownHandler = (marker.on as any).mock.calls.find(
        (call: any) => call[0] === "mousedown"
      )?.[1];

      if (mousedownHandler) {
        mousedownHandler({
          originalEvent: { stopPropagation: vi.fn(), preventDefault: vi.fn() },
        });
        
        expect(marker.setStyle).toHaveBeenCalledWith({
          radius: 8,
          color: "#FFFFFF",
          fillColor: "#8A33A6",
        });
      }
    });

    it("change le curseur en 'move' au survol d'un vertex", async () => {
      const onVertexDragEnd = vi.fn();
      const markers = await makePolylineEditable(mockPolyline, mockEquipment, mockMap, {
        onVertexDragEnd,
      });

      const marker = markers[0];
      const mouseoverHandler = (marker.on as any).mock.calls.find(
        (call: any) => call[0] === "mouseover"
      )?.[1];

      expect(mouseoverHandler).toBeDefined();
      
      if (mouseoverHandler) {
        mouseoverHandler({});
        
        expect(marker._path.style.cursor).toBe("move");
      }
    });
  });
});
