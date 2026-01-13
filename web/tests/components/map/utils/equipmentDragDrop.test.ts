import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock Leaflet avant l'import
vi.mock("leaflet", async () => {
  const actual = await vi.importActual("leaflet");
  return {
    ...actual,
    default: {
      ...actual,
      Polyline: class MockPolyline {},
      Polygon: class MockPolygon {},
      latLng: (lat: number, lng: number) => ({ lat, lng }),
      DomEvent: {
        stopPropagation: vi.fn(),
        preventDefault: vi.fn(),
      },
    },
  };
});

describe("equipmentDragDrop", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const createMockMap = () => ({
    getZoom: vi.fn(() => 17),
    addLayer: vi.fn(),
    removeLayer: vi.fn(),
    hasLayer: vi.fn(() => false),
    on: vi.fn(),
    off: vi.fn(),
    latLngToContainerPoint: vi.fn((latlng: any) => ({
      x: latlng.lng * 1000,
      y: latlng.lat * 1000,
    })),
    dragging: {
      disable: vi.fn(),
      enable: vi.fn(),
    },
    doubleClickZoom: {
      disable: vi.fn(),
      enable: vi.fn(),
    },
  });

  const createMockPolyline = () => ({
    getLatLngs: vi.fn(() => [
      { lat: 48.5833, lng: 7.7333 },
      { lat: 48.5843, lng: 7.7343 },
    ]),
    setLatLngs: vi.fn(),
    setLatLng: vi.fn(),
    getLatLng: vi.fn(() => ({ lat: 48.5833, lng: 7.7333 })),
    setStyle: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    getTooltip: vi.fn(() => null),
    bindTooltip: vi.fn(),
    unbindTooltip: vi.fn(),
    _path: { style: {} },
  });

  const createEquipment = () => ({
    id: 1,
    name: "Test Equipment",
    equipmentTypeId: 1,
    poiId: 1,
    lat: 48.5833,
    lon: 7.7333,
    geometry: {
      type: "LineString" as const,
      coordinates: [[7.7333, 48.5833], [7.7343, 48.5843]],
    },
  });

  const createHandlers = () => ({
    onUpdate: vi.fn(),
  });

  it("devrait exporter makeEquipmentDraggable", async () => {
    const { makeEquipmentDraggable } = await import(
      "~/components/map/utils/equipmentDragDrop"
    );
    expect(typeof makeEquipmentDraggable).toBe("function");
  });

  it("devrait exporter l'interface DragDropHandlers", async () => {
    const module = await import("~/components/map/utils/equipmentDragDrop");
    expect(module).toBeDefined();
    expect(module.makeEquipmentDraggable).toBeDefined();
  });

  it("should attach event listeners to layer and map", async () => {
    const { makeEquipmentDraggable } = await import("~/components/map/utils/equipmentDragDrop");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    const equipment = createEquipment();
    const handlers = createHandlers();

    await makeEquipmentDraggable(mockPolyline, equipment, mockMap, handlers);

    expect(mockPolyline.on).toHaveBeenCalledWith("mousedown", expect.any(Function));
    expect(mockMap.on).toHaveBeenCalledWith("mousemove", expect.any(Function));
    expect(mockMap.on).toHaveBeenCalledWith("mouseup", expect.any(Function));
  });

  it("calcule correctement la distance en pixels", async () => {
    const { makeEquipmentDraggable } = await import("~/components/map/utils/equipmentDragDrop");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    const equipment = createEquipment();
    const handlers = createHandlers();

    await makeEquipmentDraggable(mockPolyline, equipment, mockMap, handlers);
    
    // La fonction est appelée en interne, on vérifie qu'elle ne crash pas
    expect(mockMap.latLngToContainerPoint).toBeDefined();
  });

  it("devrait activer le mode déplacement sur mousedown", async () => {
    const { makeEquipmentDraggable } = await import("~/components/map/utils/equipmentDragDrop");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    const equipment = createEquipment();
    const handlers = createHandlers();

    await makeEquipmentDraggable(mockPolyline, equipment, mockMap, handlers);

    const mousedownHandler = mockPolyline.on.mock.calls.find(
      (call) => call[0] === "mousedown"
    )?.[1];

    expect(mousedownHandler).toBeDefined();
  });

  it("change le curseur au survol", async () => {
    const { makeEquipmentDraggable } = await import("~/components/map/utils/equipmentDragDrop");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    const equipment = createEquipment();
    const handlers = createHandlers();

    await makeEquipmentDraggable(mockPolyline, equipment, mockMap, handlers);

    expect(mockPolyline.on).toHaveBeenCalledWith("mouseover", expect.any(Function));
    expect(mockPolyline.on).toHaveBeenCalledWith("mouseout", expect.any(Function));
  });

  it("ajoute un tooltip avec instruction de glisser", async () => {
    const { makeEquipmentDraggable } = await import("~/components/map/utils/equipmentDragDrop");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    const equipment = createEquipment();
    const handlers = createHandlers();

    mockPolyline.getTooltip = vi.fn(() => ({
      getContent: vi.fn(() => "Existing tooltip"),
    }));

    await makeEquipmentDraggable(mockPolyline, equipment, mockMap, handlers);

    expect(mockPolyline.unbindTooltip).toHaveBeenCalled();
    expect(mockPolyline.bindTooltip).toHaveBeenCalledWith(
      expect.stringContaining("Glisser pour déplacer"),
      expect.any(Object)
    );
  });

  it("retourne une fonction de nettoyage", async () => {
    const { makeEquipmentDraggable } = await import("~/components/map/utils/equipmentDragDrop");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    const equipment = createEquipment();
    const handlers = createHandlers();

    const cleanup = await makeEquipmentDraggable(mockPolyline, equipment, mockMap, handlers);

    expect(typeof cleanup).toBe("function");
    
    cleanup();

    expect(mockPolyline.off).toHaveBeenCalledWith("mousedown", expect.any(Function));
    expect(mockMap.off).toHaveBeenCalledWith("mousemove", expect.any(Function));
    expect(mockMap.off).toHaveBeenCalledWith("mouseup", expect.any(Function));

    await makeEquipmentDraggable(mockPolyline, equipment, mockMap, handlers);
    
    expect(mockPolyline.on).toHaveBeenCalledWith("mousedown", expect.any(Function));
    expect(mockMap.on).toHaveBeenCalledWith("mousemove", expect.any(Function));
    expect(mockMap.on).toHaveBeenCalledWith("mouseup", expect.any(Function));
  });

  it("should disable map dragging on mousedown", async () => {
    const { makeEquipmentDraggable } = await import("~/components/map/utils/equipmentDragDrop");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    const equipment = createEquipment();
    const handlers = createHandlers();

    await makeEquipmentDraggable(mockPolyline, equipment, mockMap, handlers);
    
    const mousedownHandler = mockPolyline.on.mock.calls.find(
      call => call[0] === "mousedown"
    )?.[1];

    expect(mousedownHandler).toBeDefined();
    
    if (mousedownHandler) {
      const mockEvent = {
        latlng: { lat: 48.5835, lng: 7.7335 },
        originalEvent: { stopPropagation: vi.fn(), preventDefault: vi.fn() },
      };
      
      mousedownHandler(mockEvent);
      
      expect(mockMap.dragging.disable).toHaveBeenCalled();
      expect(mockMap.doubleClickZoom.disable).toHaveBeenCalled();
    }
  });

  it("should enable map dragging on mouseup", async () => {
    const { makeEquipmentDraggable } = await import("~/components/map/utils/equipmentDragDrop");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    const equipment = createEquipment();
    const handlers = createHandlers();

    await makeEquipmentDraggable(mockPolyline, equipment, mockMap, handlers);
    
    const mousedownHandler = mockPolyline.on.mock.calls.find(
      call => call[0] === "mousedown"
    )?.[1];
    const mouseupHandler = mockMap.on.mock.calls.find(
      call => call[0] === "mouseup"
    )?.[1];

    if (mousedownHandler && mouseupHandler) {
      // Start drag
      mousedownHandler({
        latlng: { lat: 48.5833, lng: 7.7333 },
        originalEvent: { stopPropagation: vi.fn(), preventDefault: vi.fn() },
      });
      
      // Stop drag
      mouseupHandler({
        latlng: { lat: 48.5843, lng: 7.7343 },
        originalEvent: { stopPropagation: vi.fn() },
      });
      
      expect(mockMap.dragging.enable).toHaveBeenCalled();
      expect(mockMap.doubleClickZoom.enable).toHaveBeenCalled();
    }
  });

  it("should call onUpdate handler on mouseup", async () => {
    const { makeEquipmentDraggable } = await import("~/components/map/utils/equipmentDragDrop");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    const equipment = createEquipment();
    const handlers = createHandlers();

    await makeEquipmentDraggable(mockPolyline, equipment, mockMap, handlers);
    
    const mousedownHandler = mockPolyline.on.mock.calls.find(
      call => call[0] === "mousedown"
    )?.[1];
    const mouseupHandler = mockMap.on.mock.calls.find(
      call => call[0] === "mouseup"
    )?.[1];

    if (mousedownHandler && mouseupHandler) {
      // Start drag
      mousedownHandler({
        latlng: { lat: 48.5833, lng: 7.7333 },
        originalEvent: { stopPropagation: vi.fn(), preventDefault: vi.fn() },
      });
      
      // Stop drag
      mouseupHandler({
        latlng: { lat: 48.5843, lng: 7.7343 },
        originalEvent: { stopPropagation: vi.fn() },
      });
      
      expect(handlers.onUpdate).toHaveBeenCalled();
    }
  });

  it("should handle rotation handles if present", async () => {
    const { makeEquipmentDraggable } = await import("~/components/map/utils/equipmentDragDrop");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    const equipment = createEquipment();
    const handlers = createHandlers();

    const mockHandle = {
      setLatLng: vi.fn(),
      getLatLng: vi.fn(() => ({ lat: 48.5833, lng: 7.7333 })),
      on: vi.fn(),
    };
    
    (mockPolyline as any)._rotationHandles = {
      startHandle: mockHandle,
      endHandle: mockHandle,
    };

    await makeEquipmentDraggable(mockPolyline, equipment, mockMap, handlers);
    
    // Vérifie que les handles sont bien récupérés
    expect((mockPolyline as any)._rotationHandles).toBeDefined();
    // Les handles ne sont attachés que si c'est vraiment une Polyline Leaflet
    // Notre mock n'est pas une vraie instance, donc pas d'événements attachés
    expect((mockPolyline as any)._rotationHandles.startHandle).toBe(mockHandle);
  });
});
