import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  useSelectedEventId,
  getProjectGeometries,
  filterPoisByEvent,
  filterEquipmentsByPoisAndTypes,
  mapEquipmentTypesToFrontend,
} from "~/routes/map.utils";

describe("map.utils", () => {
  describe("useSelectedEventId", () => {
    beforeEach(() => {
      // Clear sessionStorage before each test
      sessionStorage.clear();
    });

    afterEach(() => {
      sessionStorage.clear();
    });

    it("should return null when no eventId in URL or sessionStorage", () => {
      const searchParams = new URLSearchParams();
      const result = useSelectedEventId(searchParams);

      expect(result).toBeNull();
    });

    it("should return eventId from URL and store it in sessionStorage", () => {
      const searchParams = new URLSearchParams("eventId=123");
      const result = useSelectedEventId(searchParams);

      expect(result).toBe(123);
      expect(sessionStorage.getItem("selectedEventId")).toBe("123");
    });

    it("should restore eventId from sessionStorage when not in URL", () => {
      sessionStorage.setItem("selectedEventId", "456");
      const searchParams = new URLSearchParams();
      const result = useSelectedEventId(searchParams);

      expect(result).toBe(456);
    });

    it("should prioritize URL eventId over sessionStorage", () => {
      sessionStorage.setItem("selectedEventId", "999");
      const searchParams = new URLSearchParams("eventId=777");
      const result = useSelectedEventId(searchParams);

      expect(result).toBe(777);
      expect(sessionStorage.getItem("selectedEventId")).toBe("777");
    });
  });

  describe("getProjectGeometries", () => {
    it("should return empty array when selectedEventId is null", () => {
      const events = [
        { id: 1, geometries: [{ coordinates: [], name: "Test", color: "red", type: "Polygon" }] },
      ];
      const result = getProjectGeometries(null, events);

      expect(result).toEqual([{ coordinates: [], name: "Test", color: "red", type: "Polygon", eventId: 1 }]);
    });

    it("should return empty array when event is not found", () => {
      const events = [{ id: 1, geometries: [] }];
      const result = getProjectGeometries(999, events);

      expect(result).toEqual([]);
    });

    it("should return empty array when event has no geometries", () => {
      const events = [{ id: 1 }];
      const result = getProjectGeometries(1, events);

      expect(result).toEqual([]);
    });

    it("should map geometries with event ID", () => {
      const events = [
        {
          id: 42,
          geometries: [
            { coordinates: [[1, 2]], name: "Zone A", color: "blue", type: "Polygon" },
            { coordinates: [[3, 4]], name: "Zone B", color: "green", type: "LineString" },
          ],
        },
      ];
      const result = getProjectGeometries(42, events);

      expect(result).toEqual([
        {
          coordinates: [[1, 2]],
          name: "Zone A",
          color: "blue",
          type: "Polygon",
          eventId: 42,
        },
        {
          coordinates: [[3, 4]],
          name: "Zone B",
          color: "green",
          type: "LineString",
          eventId: 42,
        },
      ]);
    });
  });

  describe("filterPoisByEvent", () => {
    it("should return all POIs when selectedEventId is null", () => {
      const pois = [
        { id: 1, name: "POI 1" },
        { id: 2, name: "POI 2" },
      ];
      const result = filterPoisByEvent(null, pois);

      expect(result).toEqual(pois);
    });

    it("should filter POIs by event ID", () => {
      const pois = [
        { id: 1, eventId: 10 },
        { id: 2, eventId: 20 },
        { id: 3, eventId: 10 },
      ];
      const result = filterPoisByEvent(10, pois);

      expect(result).toHaveLength(2);
      expect(result).toEqual([
        { id: 1, eventId: 10 },
        { id: 3, eventId: 10 },
      ]);
    });

    it("should return empty array when no POIs match event", () => {
      const pois = [
        { id: 1, eventId: 10 },
        { id: 2, eventId: 20 },
      ];
      const result = filterPoisByEvent(99, pois);

      expect(result).toEqual([]);
    });
  });

  describe("filterEquipmentsByPoisAndTypes", () => {
    it("should filter equipments by event and type IDs", () => {
      const pois = [{ id: 1 }, { id: 2 }];
      const equipments = [
        { id: 101, eventId: 10, typeId: 5 },
        { id: 102, eventId: 10, typeId: 6 },
        { id: 103, eventId: 20, typeId: 5 },
        { id: 104, eventId: null, typeId: 5 }, // Sans événement, doit être inclus
      ];
      const selectedTypeIds = [5, 6];
      const selectedEventId = 10;

      const result = filterEquipmentsByPoisAndTypes(
        pois,
        equipments,
        selectedTypeIds,
        selectedEventId
      );

      expect(result).toHaveLength(3);
      expect(result).toEqual([
        { id: 101, eventId: 10, typeId: 5 },
        { id: 102, eventId: 10, typeId: 6 },
        { id: 104, eventId: null, typeId: 5 },
      ]);
    });

    it("should include equipments without eventId", () => {
      const pois = [{ id: 1 }];
      const equipments = [{ id: 101, eventId: null, typeId: 5 }];
      const selectedTypeIds = [5];
      const selectedEventId = 10;

      const result = filterEquipmentsByPoisAndTypes(
        pois,
        equipments,
        selectedTypeIds,
        selectedEventId
      );

      expect(result).toEqual([{ id: 101, eventId: null, typeId: 5 }]);
    });

    it("should include all equipments with matching type and no eventId", () => {
      const equipments = [{ id: 101, eventId: null, typeId: 5 }];
      const selectedTypeIds = [5];

      const result = filterEquipmentsByPoisAndTypes(
        [],
        equipments,
        selectedTypeIds
      );

      expect(result).toEqual([{ id: 101, eventId: null, typeId: 5 }]);
    });

    it("should handle empty selectedTypeIds", () => {
      const pois = [{ id: 1 }];
      const equipments = [{ id: 101, poiId: 1, typeId: 5 }];

      const result = filterEquipmentsByPoisAndTypes(pois, equipments, []);

      expect(result).toEqual([]);
    });
  });

  describe("mapEquipmentTypesToFrontend", () => {
    it("should transform backend types to frontend format", () => {
      const backendTypes = [
        { id: 1, name: "Barrière" },
        { id: 2, name: "Signalétique" },
      ];

      const result = mapEquipmentTypesToFrontend(backendTypes);

      expect(result).toEqual([
        {
          value: "barriere",
          label: "Barrière",
          backendId: 1,
          backendName: "Barrière",
        },
        {
          value: "signaletique",
          label: "Signalétique",
          backendId: 2,
          backendName: "Signalétique",
        },
      ]);
    });

    it("should replace spaces with underscores", () => {
      const backendTypes = [{ id: 1, name: "Point d eau" }];

      const result = mapEquipmentTypesToFrontend(backendTypes);

      expect(result[0].value).toBe("point_d_eau");
    });

    it("should replace accented characters", () => {
      const backendTypes = [{ id: 1, name: "Système électrique" }];

      const result = mapEquipmentTypesToFrontend(backendTypes);

      expect(result[0].value).toBe("systeme_electrique");
    });

    it("should handle empty array", () => {
      const result = mapEquipmentTypesToFrontend([]);

      expect(result).toEqual([]);
    });

    it("should preserve label with original accents and spaces", () => {
      const backendTypes = [{ id: 1, name: "Éclairage événementiel" }];

      const result = mapEquipmentTypesToFrontend(backendTypes);

      expect(result[0].label).toBe("Éclairage événementiel");
      expect(result[0].value).toBe("eclairage_evenementiel");
    });
  });
});
