import { describe, it, expect } from "vitest";
import type {
  Equipment,
  BackendEquipment,
  POI,
  EquipmentType,
  FrontendEquipmentType,
} from "~/components/map/types";

describe("map/types", () => {
  it("should validate Equipment interface", () => {
    const equipment: Equipment = {
      id: "eq-1",
      name: "Barrier",
      type: "barrier",
      elements: 10,
      elementLength: 2.5,
      coordinates: [7.75, 48.58],
      timestamp: new Date().toISOString(),
      poiId: 1,
    };

    expect(equipment.id).toBe("eq-1");
    expect(equipment.elements).toBe(10);
    expect(equipment.coordinates.length).toBe(2);
  });

  it("should validate BackendEquipment interface", () => {
    const backendEquipment: BackendEquipment = {
      id: 1,
      typeId: 2,
      eventId: 3,
      poiId: 4,
      elements: 10,
      elementLength: 2.5,
      lat: 48.58,
      lon: 7.75,
      geometry: {
        type: "LineString",
        coordinates: [
          [7.75, 48.58],
          [7.76, 48.59],
        ],
      },
      installAt: "2024-01-01",
      removeAt: "2024-12-31",
      type: {
        id: 2,
        name: "Barrier",
        description: "Safety barrier",
      },
    };

    expect(backendEquipment.id).toBe(1);
    expect(backendEquipment.geometry?.type).toBe("LineString");
    expect(backendEquipment.type?.name).toBe("Barrier");
  });

  it("should validate POI interface", () => {
    const poi: POI = {
      id: 1,
      name: "Place Kléber",
      address: "Place Kléber, Strasbourg",
      lat: 48.58,
      lon: 7.75,
    };

    expect(poi.name).toBe("Place Kléber");
    expect(poi.lat).toBe(48.58);
    expect(poi.lon).toBe(7.75);
  });

  it("should validate EquipmentType interface", () => {
    const equipmentType: EquipmentType = {
      id: 1,
      name: "Barrier",
      description: "Safety barrier",
      sizes: ["2m", "2.5m", "3m"],
    };

    expect(equipmentType.name).toBe("Barrier");
    expect(equipmentType.sizes?.length).toBe(3);
  });

  it("should validate FrontendEquipmentType interface", () => {
    const frontendType: FrontendEquipmentType = {
      value: "barrier",
      label: "Barrière",
    };

    expect(frontendType.value).toBe("barrier");
    expect(frontendType.label).toBe("Barrière");
  });

  it("should handle optional fields in Equipment", () => {
    const equipment: Equipment = {
      id: "eq-2",
      name: "Sign",
      type: "sign",
      elements: 5,
      coordinates: [7.75, 48.58],
      timestamp: new Date().toISOString(),
    };

    expect(equipment.elementLength).toBeUndefined();
    expect(equipment.poiId).toBeUndefined();
  });

  it("should handle optional fields in BackendEquipment", () => {
    const backendEquipment: BackendEquipment = {
      id: 2,
      typeId: 3,
      eventId: 4,
      poiId: 5,
      elements: 7,
      lat: 48.58,
      lon: 7.75,
    };

    expect(backendEquipment.geometry).toBeUndefined();
    expect(backendEquipment.installAt).toBeUndefined();
    expect(backendEquipment.removeAt).toBeUndefined();
    expect(backendEquipment.type).toBeUndefined();
  });

  it("should handle null geometry in BackendEquipment", () => {
    const backendEquipment: BackendEquipment = {
      id: 3,
      typeId: 4,
      eventId: 5,
      poiId: 6,
      elements: 3,
      lat: 48.58,
      lon: 7.75,
      geometry: null,
    };

    expect(backendEquipment.geometry).toBeNull();
  });
});
