import { describe, it, expect } from "vitest";
import type {
  Equipment,
  PointOfInterest,
  Geometry,
  Event,
  EventStatus,
  HighlightedItem,
} from "~/types/calendar";

describe("Calendar Types", () => {
  describe("Equipment", () => {
    it("should create a valid Equipment object", () => {
      const equipment: Equipment = {
        id: 1,
        elements: 5,
        elementLength: 10,
        type: {
          id: 1,
          name: "Barrière",
        },
      };

      expect(equipment.id).toBe(1);
      expect(equipment.elements).toBe(5);
      expect(equipment.elementLength).toBe(10);
      expect(equipment.type.name).toBe("Barrière");
    });

    it("should allow null elementLength", () => {
      const equipment: Equipment = {
        id: 2,
        elements: 3,
        elementLength: null,
        type: {
          id: 2,
          name: "Signalisation",
        },
      };

      expect(equipment.elementLength).toBeNull();
    });

    it("should allow optional elementLength", () => {
      const equipment: Equipment = {
        id: 3,
        elements: 2,
        type: {
          id: 3,
          name: "Panneau",
        },
      };

      expect(equipment.elementLength).toBeUndefined();
    });
  });

  describe("PointOfInterest", () => {
    it("should create a valid PointOfInterest with required fields", () => {
      const poi: PointOfInterest = {
        id: 1,
        name: "Point A",
        lat: 48.5734,
        lon: 7.7521,
        geometryId: 1,
      };

      expect(poi.id).toBe(1);
      expect(poi.name).toBe("Point A");
      expect(poi.lat).toBe(48.5734);
      expect(poi.lon).toBe(7.7521);
      expect(poi.geometryId).toBe(1);
    });

    it("should create a PointOfInterest with all optional fields", () => {
      const poi: PointOfInterest = {
        id: 2,
        name: "Point B",
        address: "123 Rue de la Paix",
        lat: 48.5834,
        lon: 7.7621,
        comment: "Point important",
        photos: ["photo1.jpg", "photo2.jpg"],
        expectedInstall: "2026-01-15",
        expectedRemove: "2026-01-20",
        geometryId: 2,
        eventId: 1,
        equipments: [],
      };

      expect(poi.address).toBe("123 Rue de la Paix");
      expect(poi.comment).toBe("Point important");
      expect(poi.expectedInstall).toBe("2026-01-15");
      expect(poi.expectedRemove).toBe("2026-01-20");
      expect(poi.eventId).toBe(1);
      expect(poi.equipments).toEqual([]);
    });

    it("should handle equipments array", () => {
      const equipment: Equipment = {
        id: 1,
        elements: 5,
        type: { id: 1, name: "Barrière" },
      };

      const poi: PointOfInterest = {
        id: 3,
        name: "Point C",
        lat: 48.5934,
        lon: 7.7721,
        geometryId: 3,
        equipments: [equipment],
      };

      expect(poi.equipments).toHaveLength(1);
      expect(poi.equipments?.[0].type.name).toBe("Barrière");
    });
  });

  describe("Geometry", () => {
    it("should create a valid Geometry", () => {
      const poi: PointOfInterest = {
        id: 1,
        name: "Point A",
        lat: 48.5734,
        lon: 7.7521,
        geometryId: 1,
      };

      const geometry: Geometry = {
        id: 1,
        type: "LineString",
        points: [poi],
      };

      expect(geometry.id).toBe(1);
      expect(geometry.type).toBe("LineString");
      expect(geometry.points).toHaveLength(1);
      expect(geometry.points[0].name).toBe("Point A");
    });

    it("should handle multiple points", () => {
      const points: PointOfInterest[] = [
        {
          id: 1,
          name: "Point A",
          lat: 48.5734,
          lon: 7.7521,
          geometryId: 1,
        },
        {
          id: 2,
          name: "Point B",
          lat: 48.5834,
          lon: 7.7621,
          geometryId: 1,
        },
      ];

      const geometry: Geometry = {
        id: 1,
        type: "Polygon",
        points,
      };

      expect(geometry.points).toHaveLength(2);
      expect(geometry.type).toBe("Polygon");
    });
  });

  describe("Event", () => {
    it("should create a valid Event with required fields", () => {
      const event: Event = {
        id: 1,
      };

      expect(event.id).toBe(1);
    });

    it("should create an Event with all optional fields", () => {
      const geometry: Geometry = {
        id: 1,
        type: "LineString",
        points: [],
      };

      const event: Event = {
        id: 2,
        title: "Festival 2026",
        startDate: "2026-06-01",
        endDate: "2026-06-15",
        geometries: [geometry],
      };

      expect(event.title).toBe("Festival 2026");
      expect(event.startDate).toBe("2026-06-01");
      expect(event.endDate).toBe("2026-06-15");
      expect(event.geometries).toHaveLength(1);
    });

    it("should handle empty geometries array", () => {
      const event: Event = {
        id: 3,
        title: "Event vide",
        geometries: [],
      };

      expect(event.geometries).toEqual([]);
    });
  });

  describe("EventStatus", () => {
    it("should create a valid EventStatus", () => {
      const status: EventStatus = {
        color: "green",
        message: "Tout est prêt",
        needsButton: false,
      };

      expect(status.color).toBe("green");
      expect(status.message).toBe("Tout est prêt");
      expect(status.needsButton).toBe(false);
    });

    it("should handle warning status", () => {
      const status: EventStatus = {
        color: "orange",
        message: "Attention requise",
        needsButton: true,
      };

      expect(status.color).toBe("orange");
      expect(status.needsButton).toBe(true);
    });

    it("should handle error status", () => {
      const status: EventStatus = {
        color: "red",
        message: "Problème détecté",
        needsButton: true,
      };

      expect(status.color).toBe("red");
      expect(status.message).toBe("Problème détecté");
    });
  });

  describe("HighlightedItem", () => {
    it("should create a valid install HighlightedItem", () => {
      const item: HighlightedItem = {
        pointId: 1,
        type: "install",
      };

      expect(item.pointId).toBe(1);
      expect(item.type).toBe("install");
    });

    it("should create a valid remove HighlightedItem", () => {
      const item: HighlightedItem = {
        pointId: 2,
        type: "remove",
      };

      expect(item.pointId).toBe(2);
      expect(item.type).toBe("remove");
    });
  });
});
