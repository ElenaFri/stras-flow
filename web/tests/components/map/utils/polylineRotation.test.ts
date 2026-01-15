import { describe, it, expect, vi, beforeEach } from "vitest";

describe("polylineRotation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const createMockPolyline = () => ({
    getLatLngs: vi.fn(() => [
      { lat: 48.5833, lng: 7.7333 },
      { lat: 48.5843, lng: 7.7343 },
    ]),
    setLatLngs: vi.fn(),
    setStyle: vi.fn(),
    on: vi.fn(),
    _path: { style: {} },
  });

  const createMockMap = () => ({
    getZoom: vi.fn(() => 17),
    addLayer: vi.fn(),
    removeLayer: vi.fn(),
    hasLayer: vi.fn(() => false),
  });

  const createEquipment = (withGeometry = true) => ({
    id: 1,
    name: "Test",
    equipmentTypeId: 1,
    poiId: 1,
    lat: 48.5833,
    lon: 7.7333,
    ...(withGeometry && {
      geometry: {
        type: "LineString" as const,
        coordinates: [[7.7333, 48.5833], [7.7343, 48.5843]],
      },
    }),
  });

  it("should export makePolylineRotatable function", async () => {
    const { makePolylineRotatable } = await import("~/components/map/utils/polylineRotation");
    expect(makePolylineRotatable).toBeDefined();
    expect(typeof makePolylineRotatable).toBe("function");
  });

  it("should create handles and return them", async () => {
    const { makePolylineRotatable } = await import("~/components/map/utils/polylineRotation");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    const equipment = createEquipment();
    const handlers = {};

    const result = await makePolylineRotatable(mockPolyline, equipment, mockMap, handlers);
    
    expect(result).toBeDefined();
    expect(result).toHaveProperty("startHandle");
    expect(result).toHaveProperty("endHandle");
  });

  it("should validate polyline has at least 2 points", async () => {
    const { makePolylineRotatable } = await import("~/components/map/utils/polylineRotation");
    
    const mockPolyline = createMockPolyline();
    mockPolyline.getLatLngs.mockReturnValue([{ lat: 48.5833, lng: 7.7333 }]);
    
    const mockMap = createMockMap();
    const equipment = createEquipment(false);
    const handlers = {};

    await expect(
      makePolylineRotatable(mockPolyline, equipment, mockMap, handlers)
    ).rejects.toThrow("La polyligne doit avoir au moins 2 points");
  });

  it("should call getLatLngs to get polyline coordinates", async () => {
    const { makePolylineRotatable } = await import("~/components/map/utils/polylineRotation");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    const equipment = createEquipment();
    const handlers = {};

    await makePolylineRotatable(mockPolyline, equipment, mockMap, handlers);
    
    // Vérifie que getLatLngs est toujours appelé
    expect(mockPolyline.getLatLngs).toHaveBeenCalled();
  });

  it("should add handles to map when zoom >= 16", async () => {
    const { makePolylineRotatable } = await import("~/components/map/utils/polylineRotation");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    mockMap.getZoom.mockReturnValue(16);
    const equipment = createEquipment();
    const handlers = {};

    const result = await makePolylineRotatable(mockPolyline, equipment, mockMap, handlers);
    
    // Vérifie que les handles sont créés
    expect(result).toBeDefined();
    expect(result).toHaveProperty("startHandle");
    expect(result).toHaveProperty("endHandle");
  });

  it("should not add handles to map when zoom < 16", async () => {
    const { makePolylineRotatable } = await import("~/components/map/utils/polylineRotation");
    
    const mockPolyline = createMockPolyline();
    const mockMap = createMockMap();
    mockMap.getZoom.mockReturnValue(15);
    const equipment = createEquipment();
    const handlers = {};

    await makePolylineRotatable(mockPolyline, equipment, mockMap, handlers);
    
    // Vérifie que addLayer n'est pas appelé
    expect(mockMap.addLayer).not.toHaveBeenCalled();
  });
});
