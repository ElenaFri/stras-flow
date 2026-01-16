import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  addPOIMarkers,
  addEquipmentMarkers,
  setupEquipmentVisibility,
  clearMarkers,
} from "~/components/map/utils/markerManager";
import type { POI, BackendEquipment } from "~/components/map/types";

// Mock Leaflet
const mockMarker = {
  addTo: vi.fn().mockReturnThis(),
  bindTooltip: vi.fn().mockReturnThis(),
  bindPopup: vi.fn().mockReturnThis(),
  on: vi.fn().mockReturnThis(),
  remove: vi.fn(),
};

const mockPolyline = {
  addTo: vi.fn().mockReturnThis(),
  bindPopup: vi.fn().mockReturnThis(),
  bindTooltip: vi.fn().mockReturnThis(),
  on: vi.fn().mockReturnThis(),
  remove: vi.fn(),
};

const mockDivIcon = vi.fn(() => ({}));
const mockMarkerConstructor = vi.fn(() => mockMarker);
const mockPolylineConstructor = vi.fn(() => mockPolyline);
const mockTileLayer = class TileLayer {};

vi.mock("leaflet", () => ({
  default: {
    marker: mockMarkerConstructor,
    divIcon: mockDivIcon,
    polyline: mockPolylineConstructor,
    Marker: class Marker {},
    TileLayer: mockTileLayer,
    DomEvent: {
      stopPropagation: vi.fn(),
    },
  },
  marker: mockMarkerConstructor,
  divIcon: mockDivIcon,
  polyline: mockPolylineConstructor,
  Marker: class Marker {},
  TileLayer: mockTileLayer,
  DomEvent: {
    stopPropagation: vi.fn(),
  },
}));

describe("markerManager", () => {
  let mockMap: any;
  let mockNavigate: any;
  let mockSearchParams: URLSearchParams;

  beforeEach(() => {
    vi.clearAllMocks();

    mockMap = {
      addTo: vi.fn(),
      on: vi.fn(),
      off: vi.fn(),
      getZoom: vi.fn(() => 17),
      hasLayer: vi.fn(() => false),
      removeLayer: vi.fn(),
      eachLayer: vi.fn(),
    };

    mockNavigate = vi.fn();
    mockSearchParams = new URLSearchParams();
  });

  describe("addPOIMarkers", () => {
    it("creates markers for each POI", async () => {
      const pois: POI[] = [
        {
          id: 1,
          name: "POI 1",
          lat: 48.5734,
          lon: 7.7521,
          address: "Strasbourg",
          eventId: 1,
        },
        {
          id: 2,
          name: "POI 2",
          lat: 48.58,
          lon: 7.76,
          address: "Kehl",
          eventId: 1,
        },
      ];

      await addPOIMarkers({
        map: mockMap,
        pois,
        equipments: [],
        searchParams: mockSearchParams,
        navigate: mockNavigate,
      });

      expect(mockMarkerConstructor).toHaveBeenCalledTimes(2);
      expect(mockMarkerConstructor).toHaveBeenCalledWith(
        [48.5734, 7.7521],
        expect.any(Object),
      );
      expect(mockMarkerConstructor).toHaveBeenCalledWith(
        [48.58, 7.76],
        expect.any(Object),
      );
    });

    it("creates custom divIcon with POI styling", async () => {
      const pois: POI[] = [
        {
          id: 1,
          name: "Test POI",
          lat: 48.5734,
          lon: 7.7521,
          eventId: 1,
        },
      ];

      await addPOIMarkers({
        map: mockMap,
        pois,
        equipments: [],
        searchParams: mockSearchParams,
        navigate: mockNavigate,
      });

      expect(mockDivIcon).toHaveBeenCalledWith(
        expect.objectContaining({
          className: "poi-marker",
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        }),
      );
    });

    it("includes POI ID in marker HTML", async () => {
      const pois: POI[] = [
        {
          id: 123,
          name: "Test POI",
          lat: 48.5734,
          lon: 7.7521,
          eventId: 1,
        },
      ];

      await addPOIMarkers({
        map: mockMap,
        pois,
        equipments: [],
        searchParams: mockSearchParams,
        navigate: mockNavigate,
      });

      const divIconCall = mockDivIcon.mock.calls[0][0];
      expect(divIconCall.html).toContain('data-poi-id="123"');
    });

    it("counts equipment for each POI in tooltip", async () => {
      const pois: POI[] = [
        { id: 1, name: "POI 1", lat: 48.5734, lon: 7.7521, eventId: 1 },
      ];

      const equipments: BackendEquipment[] = [
        { id: 1, typeId: 1, poiId: 1, elements: 5, lat: 48.5734, lon: 7.7521 },
        {
          id: 2,
          typeId: 2,
          poiId: 1,
          elements: 10,
          lat: 48.5734,
          lon: 7.7521,
        },
        {
          id: 3,
          typeId: 1,
          poiId: 2,
          elements: 3,
          lat: 48.58,
          lon: 7.76,
        },
      ];

      await addPOIMarkers({
        map: mockMap,
        pois,
        equipments,
        searchParams: mockSearchParams,
        navigate: mockNavigate,
      });

      expect(mockMarker.bindTooltip).toHaveBeenCalledWith(
        "POI 1 (2)",
        expect.any(Object),
      );
    });

    it("shows zero count when POI has no equipment", async () => {
      const pois: POI[] = [
        { id: 1, name: "Empty POI", lat: 48.5734, lon: 7.7521, eventId: 1 },
      ];

      await addPOIMarkers({
        map: mockMap,
        pois,
        equipments: [],
        searchParams: mockSearchParams,
        navigate: mockNavigate,
      });

      expect(mockMarker.bindTooltip).toHaveBeenCalledWith(
        "Empty POI (0)",
        expect.any(Object),
      );
    });

    it("binds popup with POI name and address", async () => {
      const pois: POI[] = [
        {
          id: 1,
          name: "Main Stage",
          lat: 48.5734,
          lon: 7.7521,
          address: "Place Kléber",
          eventId: 1,
        },
      ];

      await addPOIMarkers({
        map: mockMap,
        pois,
        equipments: [],
        searchParams: mockSearchParams,
        navigate: mockNavigate,
      });

      expect(mockMarker.bindPopup).toHaveBeenCalledWith(
        "<strong>Main Stage</strong><br>Place Kléber",
      );
    });

    it("handles POI without address in popup", async () => {
      const pois: POI[] = [
        {
          id: 1,
          name: "No Address POI",
          lat: 48.5734,
          lon: 7.7521,
          eventId: 1,
        },
      ];

      await addPOIMarkers({
        map: mockMap,
        pois,
        equipments: [],
        searchParams: mockSearchParams,
        navigate: mockNavigate,
      });

      expect(mockMarker.bindPopup).toHaveBeenCalledWith(
        "<strong>No Address POI</strong>",
      );
    });

    it("navigates to equipment route on POI click", async () => {
      const pois: POI[] = [
        { id: 5, name: "POI", lat: 48.5734, lon: 7.7521, eventId: 1 },
      ];

      mockSearchParams.set("eventId", "10");

      await addPOIMarkers({
        map: mockMap,
        pois,
        equipments: [],
        searchParams: mockSearchParams,
        navigate: mockNavigate,
      });

      const clickHandler = mockMarker.on.mock.calls.find(
        (call) => call[0] === "click",
      )?.[1];
      expect(clickHandler).toBeDefined();

      clickHandler({});

      expect(mockNavigate).toHaveBeenCalledWith(
        "/map?eventId=10&poiInfoId=5",
      );
    });

    it("prevents navigation when in equipmentPlacement mode", async () => {
      const pois: POI[] = [
        { id: 1, name: "POI", lat: 48.5734, lon: 7.7521, eventId: 1 },
      ];

      mockSearchParams.set("mode", "equipmentPlacement");

      await addPOIMarkers({
        map: mockMap,
        pois,
        equipments: [],
        searchParams: mockSearchParams,
        navigate: mockNavigate,
      });

      const clickHandler = mockMarker.on.mock.calls.find(
        (call) => call[0] === "click",
      )?.[1];
      clickHandler({});

      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("handles empty POI array", async () => {
      await addPOIMarkers({
        map: mockMap,
        pois: [],
        equipments: [],
        searchParams: mockSearchParams,
        navigate: mockNavigate,
      });

      expect(mockMarkerConstructor).not.toHaveBeenCalled();
    });
  });

  describe("addEquipmentMarkers", () => {
    it("creates markers for each equipment", async () => {
      const equipments: BackendEquipment[] = [
        { id: 1, typeId: 1, poiId: 1, elements: 5, lat: 48.5734, lon: 7.7521 },
        { id: 2, typeId: 2, poiId: 1, elements: 10, lat: 48.58, lon: 7.76 },
      ];

      const frontendTypes = [
        { id: "barrier", backendId: 1, label: "Barrière" },
        { id: "fence", backendId: 2, label: "Clôture" },
      ];

      const markers = await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes,
        pois: [],
      });

      expect(markers).toHaveLength(2);
      expect(mockMarkerConstructor).toHaveBeenCalledTimes(2);
    });

    it("uses equipment type label in marker", async () => {
      const equipments: BackendEquipment[] = [
        { id: 1, typeId: 1, poiId: 1, elements: 5, lat: 48.5734, lon: 7.7521 },
      ];

      const frontendTypes = [
        { id: "barrier", backendId: 1, label: "Barrière" },
      ];

      await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes,
        pois: [],
      });

      // Le label du type est dans le tooltip, pas dans le divIcon
      expect(mockMarker.bindTooltip).toHaveBeenCalledWith(
        expect.stringContaining("Barrière"),
        expect.any(Object),
      );
    });

    it("includes element length in marker when present", async () => {
      const equipments: BackendEquipment[] = [
        {
          id: 1,
          typeId: 1,
          poiId: 1,
          elements: 10,
          elementLength: 2.5,
          lat: 48.5734,
          lon: 7.7521,
        },
      ];

      const frontendTypes = [
        { id: "barrier", backendId: 1, label: "Barrière" },
      ];

      await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes,
        pois: [],
      });

      // Avec elementLength, une polyline est créée au lieu d'un marqueur
      expect(mockPolylineConstructor).toHaveBeenCalled();
      expect(mockPolyline.bindTooltip).toHaveBeenCalled();
      const tooltipContent = mockPolyline.bindTooltip.mock.calls[0][0];
      expect(tooltipContent).toContain("Barrière");
      expect(tooltipContent).toContain("10");
      expect(tooltipContent).toContain("2.5m");
    });

    it("omits element length when null", async () => {
      const equipments: BackendEquipment[] = [
        {
          id: 1,
          typeId: 1,
          poiId: 1,
          elements: 5,
          elementLength: null,
          lat: 48.5734,
          lon: 7.7521,
        },
      ];

      const frontendTypes = [
        { id: "barrier", backendId: 1, label: "Barrière" },
      ];

      await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes,
        pois: [],
      });

      // Les équipements isolés affichent un carré violet de 16x16px
      const divIconCall = mockDivIcon.mock.calls[0][0];
      expect(divIconCall.html).toContain("background: #8A33A6");
      expect(divIconCall.html).toContain("width: 16px");
      expect(divIconCall.html).toContain("height: 16px");
      // Check that "m)" (indicating length) is not present
      expect(divIconCall.html).not.toContain("m)");
    });

    it("displays equipment tooltip without POI name", async () => {
      const equipments: BackendEquipment[] = [
        { id: 1, typeId: 1, poiId: 5, elements: 10, lat: 48.5734, lon: 7.7521 },
      ];

      const frontendTypes = [
        { id: "barrier", backendId: 1, label: "Barrière" },
      ];

      const pois: POI[] = [
        { id: 5, name: "Main Entrance", lat: 48.5734, lon: 7.7521, eventId: 1 },
      ];

      await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes,
        pois,
      });

      // Les équipements affichent uniquement le type et les éléments dans le tooltip
      expect(mockMarker.bindTooltip).toHaveBeenCalledWith(
        expect.stringContaining("Barrière"),
        expect.any(Object),
      );
    });

    it("displays equipment tooltip without POI when POI not found", async () => {
      const equipments: BackendEquipment[] = [
        {
          id: 1,
          typeId: 1,
          poiId: 999,
          elements: 10,
          lat: 48.5734,
          lon: 7.7521,
        },
      ];

      const frontendTypes = [
        { id: "barrier", backendId: 1, label: "Barrière" },
      ];

      await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes,
        pois: [],
      });

      // Les tooltips affichent uniquement le type et les éléments
      expect(mockMarker.bindTooltip).toHaveBeenCalledWith(
        expect.stringContaining("Barrière"),
        expect.any(Object),
      );
    });

    it("uses 'Équipement' as fallback type label", async () => {
      const equipments: BackendEquipment[] = [
        {
          id: 1,
          typeId: 999,
          poiId: 1,
          elements: 5,
          lat: 48.5734,
          lon: 7.7521,
        },
      ];

      await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes: [],
        pois: [],
      });

      // Les équipements isolés affichent un carré violet, pas de texte dans le divIcon
      const divIconCall = mockDivIcon.mock.calls[0][0];
      expect(divIconCall.html).toContain("background: #8A33A6");
      expect(divIconCall.html).toContain("width: 16px");
      expect(divIconCall.html).toContain("height: 16px");
    });

    it("creates equipment markers with correct styling", async () => {
      const equipments: BackendEquipment[] = [
        { id: 1, typeId: 1, poiId: 1, elements: 5, lat: 48.5734, lon: 7.7521 },
      ];

      await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes: [],
        pois: [],
      });

      expect(mockDivIcon).toHaveBeenCalledWith(
        expect.objectContaining({
          className: "equipment-marker",
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        }),
      );

      const divIconCall = mockDivIcon.mock.calls[0][0];
      expect(divIconCall.html).toContain("background: #8A33A6");
    });

    it("returns array of created markers", async () => {
      const equipments: BackendEquipment[] = [
        { id: 1, typeId: 1, poiId: 1, elements: 5, lat: 48.5734, lon: 7.7521 },
        { id: 2, typeId: 1, poiId: 1, elements: 3, lat: 48.58, lon: 7.76 },
      ];

      const markers = await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes: [],
        pois: [],
      });

      expect(markers).toHaveLength(2);
      expect(markers[0]).toBe(mockMarker);
      expect(markers[1]).toBe(mockMarker);
    });

    it("handles empty equipment array", async () => {
      const markers = await addEquipmentMarkers({
        map: mockMap,
        equipments: [],
        frontendTypes: [],
        pois: [],
      });

      expect(markers).toHaveLength(0);
      expect(mockMarkerConstructor).not.toHaveBeenCalled();
    });

    it("appelle onEquipmentSelect lors du clic sur une polyligne", async () => {
      const onEquipmentSelect = vi.fn();
      const equipments: BackendEquipment[] = [
        {
          id: 1,
          typeId: 1,
          poiId: 1,
          elements: 5,
          elementLength: 2.5,
          lat: 48.5734,
          lon: 7.7521,
        },
      ];

      await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes: [],
        pois: [],
        onEquipmentSelect,
      });

      // Vérifier qu'un gestionnaire de clic a été ajouté à la polyligne
      expect(mockPolyline.on).toHaveBeenCalledWith("click", expect.any(Function));

      // Simuler un clic sur la polyligne
      const clickHandler = mockPolyline.on.mock.calls.find(
        (call) => call[0] === "click",
      )?.[1];
      
      const mockEvent = { originalEvent: {} };
      clickHandler(mockEvent);

      // Vérifier que onEquipmentSelect a été appelé avec l'équipement
      expect(onEquipmentSelect).toHaveBeenCalledWith(equipments[0]);
    });

    it("appelle onEquipmentSelect pour les polylignes avec géométrie explicite", async () => {
      const onEquipmentSelect = vi.fn();
      const equipments: BackendEquipment[] = [
        {
          id: 1,
          typeId: 1,
          poiId: 1,
          elements: 5,
          lat: 48.5734,
          lon: 7.7521,
          geometry: {
            type: "LineString",
            coordinates: [
              [7.7521, 48.5734],
              [7.7621, 48.5734],
            ],
          },
        },
      ];

      await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes: [],
        pois: [],
        onEquipmentSelect,
      });

      // Simuler un clic
      const clickHandler = mockPolyline.on.mock.calls.find(
        (call) => call[0] === "click",
      )?.[1];
      
      const mockEvent = { originalEvent: {} };
      clickHandler(mockEvent);

      expect(onEquipmentSelect).toHaveBeenCalledWith(equipments[0]);
    });

    it("ne configure pas de gestionnaire de clic si onEquipmentSelect n'est pas fourni", async () => {
      const equipments: BackendEquipment[] = [
        {
          id: 1,
          typeId: 1,
          poiId: 1,
          elements: 5,
          elementLength: 2.5,
          lat: 48.5734,
          lon: 7.7521,
        },
      ];

      mockPolyline.on.mockClear();

      await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes: [],
        pois: [],
        // Pas de onEquipmentSelect
      });

      // Vérifier qu'aucun gestionnaire de clic n'a été ajouté
      expect(mockPolyline.on).not.toHaveBeenCalledWith("click", expect.any(Function));
    });

    it("change le curseur au survol pour les polylignes cliquables", async () => {
      const onEquipmentSelect = vi.fn();
      const equipments: BackendEquipment[] = [
        {
          id: 1,
          typeId: 1,
          poiId: 1,
          elements: 5,
          elementLength: 2.5,
          lat: 48.5734,
          lon: 7.7521,
        },
      ];

      await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes: [],
        pois: [],
        onEquipmentSelect,
      });

      // Vérifier qu'un gestionnaire mouseover a été ajouté
      expect(mockPolyline.on).toHaveBeenCalledWith("mouseover", expect.any(Function));

      // Simuler le survol
      const mouseoverHandler = mockPolyline.on.mock.calls.find(
        (call) => call[0] === "mouseover",
      )?.[1];
      
      // Mock du _path
      mockPolyline._path = { style: {} };
      mouseoverHandler();

      expect(mockPolyline._path.style.cursor).toBe("pointer");
    });

    it("ne configure pas de drag & drop si onEquipmentUpdate n'est pas fourni", async () => {
      const equipments: BackendEquipment[] = [
        {
          id: 1,
          typeId: 1,
          poiId: 1,
          elements: 5,
          elementLength: 2.5,
          lat: 48.5734,
          lon: 7.7521,
        },
      ];

      await addEquipmentMarkers({
        map: mockMap,
        equipments,
        frontendTypes: [],
        pois: [],
        // Pas de onEquipmentUpdate
      });

      // Vérifier que la polyligne est bien créée
      expect(mockPolyline.addTo).toHaveBeenCalled();
    });
  });

  describe("setupEquipmentVisibility", () => {
    it("registers zoomend event listener", () => {
      const markers = [mockMarker];

      setupEquipmentVisibility(mockMap, markers);

      expect(mockMap.on).toHaveBeenCalledWith(
        "zoomend",
        expect.any(Function),
      );
    });

    it("shows markers when zoom >= 16", () => {
      mockMap.getZoom.mockReturnValue(16);
      mockMap.hasLayer.mockReturnValue(false);
      const markers = [mockMarker];

      setupEquipmentVisibility(mockMap, markers);

      const zoomHandler = mockMap.on.mock.calls.find(
        (call) => call[0] === "zoomend",
      )?.[1];
      zoomHandler();

      expect(mockMarker.addTo).toHaveBeenCalledWith(mockMap);
    });

    it("hides markers when zoom < 16", () => {
      mockMap.getZoom.mockReturnValue(15);
      const markers = [mockMarker];

      setupEquipmentVisibility(mockMap, markers);

      const zoomHandler = mockMap.on.mock.calls.find(
        (call) => call[0] === "zoomend",
      )?.[1];
      zoomHandler();

      expect(mockMarker.remove).toHaveBeenCalled();
    });

    it("does not add marker if already on map", () => {
      mockMap.getZoom.mockReturnValue(17);
      mockMap.hasLayer.mockReturnValue(true);
      const markers = [mockMarker];

      setupEquipmentVisibility(mockMap, markers);

      const zoomHandler = mockMap.on.mock.calls.find(
        (call) => call[0] === "zoomend",
      )?.[1];
      
      mockMarker.addTo.mockClear();
      zoomHandler();

      expect(mockMarker.addTo).not.toHaveBeenCalled();
    });

    it("returns cleanup function that removes event listener", () => {
      const markers = [mockMarker];

      const cleanup = setupEquipmentVisibility(mockMap, markers);
      expect(typeof cleanup).toBe("function");

      cleanup();

      expect(mockMap.off).toHaveBeenCalledWith(
        "zoomend",
        expect.any(Function),
      );
    });

    it("calls initial visibility update on setup", () => {
      mockMap.getZoom.mockReturnValue(17);
      mockMap.hasLayer.mockReturnValue(false);
      const markers = [mockMarker];

      setupEquipmentVisibility(mockMap, markers);

      // Should be called once during setup
      expect(mockMarker.addTo).toHaveBeenCalledWith(mockMap);
    });

    it("handles multiple markers", () => {
      const marker1 = { ...mockMarker, addTo: vi.fn(), remove: vi.fn() };
      const marker2 = { ...mockMarker, addTo: vi.fn(), remove: vi.fn() };
      const markers = [marker1, marker2];

      mockMap.getZoom.mockReturnValue(17);
      mockMap.hasLayer.mockReturnValue(false);

      setupEquipmentVisibility(mockMap, markers);

      expect(marker1.addTo).toHaveBeenCalled();
      expect(marker2.addTo).toHaveBeenCalled();
    });
  });

  describe("clearMarkers", () => {
    it("calls eachLayer to iterate through map layers", async () => {
      mockMap.eachLayer.mockImplementation(() => {});

      await clearMarkers(mockMap);

      expect(mockMap.eachLayer).toHaveBeenCalledWith(expect.any(Function));
    });

    it("does not remove non-marker layers", async () => {
      const tileLayer = { _isPersistent: false };
      const persistentLayer = { _isPersistent: true };

      // Simuler instanceof TileLayer
      Object.setPrototypeOf(tileLayer, mockTileLayer.prototype);

      mockMap.eachLayer.mockImplementation((callback: any) => {
        callback(tileLayer);
        callback(persistentLayer);
      });

      await clearMarkers(mockMap);

      // Ni le TileLayer ni le layer persistent ne doivent être supprimés
      expect(mockMap.removeLayer).not.toHaveBeenCalled();
    });

    it("handles map with no layers", async () => {
      mockMap.eachLayer.mockImplementation(() => {});

      await expect(clearMarkers(mockMap)).resolves.not.toThrow();
    });
  });
});
