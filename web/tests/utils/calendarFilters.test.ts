import { describe, it, expect } from "vitest";
import {
  filterInstallPoints,
  filterRemovePoints,
  getEventStatus,
  getPointStatus,
  getDaysUntil,
  formatDateTime,
  isDateOverdue,
  getEventPoints,
  VALIDATED_DATE,
} from "~/utils/calendarFilters";
import type { Event, PointOfInterest } from "~/types/calendar";

describe("calendarFilters", () => {
  describe("filterInstallPoints", () => {
    it("should filter and sort points by expectedInstall date", () => {
      const points: PointOfInterest[] = [
        {
          id: 1,
          name: "Point A",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          expectedInstall: "2025-12-25T10:00:00.000Z",
        },
        {
          id: 2,
          name: "Point B",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          expectedInstall: "2025-12-20T10:00:00.000Z",
        },
        {
          id: 3,
          name: "Point C",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          expectedInstall: undefined,
        },
      ];

      const result = filterInstallPoints(points);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe(2); // Plus tôt en premier
      expect(result[1].id).toBe(1);
    });

    it("should exclude points with validated install date", () => {
      const points: PointOfInterest[] = [
        {
          id: 1,
          name: "Point A",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          expectedInstall: `${VALIDATED_DATE}T00:00:00.000Z`,
        },
        {
          id: 2,
          name: "Point B",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          expectedInstall: "2025-12-20T10:00:00.000Z",
        },
      ];

      const result = filterInstallPoints(points);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(2);
    });

    it("should return empty array when no valid install points", () => {
      const points: PointOfInterest[] = [
        {
          id: 1,
          name: "Point A",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          expectedInstall: undefined,
        },
      ];

      const result = filterInstallPoints(points);

      expect(result).toHaveLength(0);
    });
  });

  describe("filterRemovePoints", () => {
    it("should filter and sort points by expectedRemove date", () => {
      const points: PointOfInterest[] = [
        {
          id: 1,
          name: "Point A",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          eventId: 1,
          expectedRemove: "2025-12-25T10:00:00.000Z",
        },
        {
          id: 2,
          name: "Point B",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          eventId: 1,
          expectedRemove: "2025-12-20T10:00:00.000Z",
        },
      ];

      const events: Event[] = [
        {
          id: 1,
          title: "Event 1",
          startDate: "2025-12-30T10:00:00.000Z",
          endDate: "2026-01-05T10:00:00.000Z",
          geometries: [],
        },
      ];

      const result = filterRemovePoints(points, events);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe(2); // Plus tôt en premier
      expect(result[1].id).toBe(1);
    });

    it("should exclude points with validated remove date", () => {
      const points: PointOfInterest[] = [
        {
          id: 1,
          name: "Point A",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          eventId: 1,
          expectedRemove: `${VALIDATED_DATE}T00:00:00.000Z`,
        },
        {
          id: 2,
          name: "Point B",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          eventId: 1,
          expectedRemove: "2025-12-20T10:00:00.000Z",
        },
      ];

      const events: Event[] = [];

      const result = filterRemovePoints(points, events);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(2);
    });
  });

  describe("getEventStatus", () => {
    it("should return yellow status when event has no points", () => {
      const event: Event = {
        id: 1,
        title: "Event 1",
        startDate: "2025-12-30T10:00:00.000Z",
        geometries: [],
      };

      const result = getEventStatus(event, []);

      expect(result).toEqual({
        color: "rgba(255, 215, 0, 0.4)",
        message: "Aucun point d'intérêt",
        needsButton: true,
      });
    });

    it("should return null when event has no start date", () => {
      const event: Event = {
        id: 1,
        title: "Event 1",
        geometries: [],
      };

      const result = getEventStatus(event, []);

      expect(result).toBeNull();
    });

    it("should detect unscheduled install within 3 days", () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const event: Event = {
        id: 1,
        title: "Event 1",
        startDate: tomorrow.toISOString(),
        geometries: [],
      };

      const points: PointOfInterest[] = [
        {
          id: 1,
          name: "Point A",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          expectedInstall: undefined, // Pas de date prévue
        },
      ];

      const result = getEventStatus(event, points);

      expect(result?.color).toBe("rgba(255, 0, 0, 0.3)");
      expect(result?.message).toBe("Date de pose toujours pas prévue");
    });

    it("should detect unscheduled remove within 1 day", () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const event: Event = {
        id: 1,
        title: "Event 1",
        startDate: tomorrow.toISOString(),
        geometries: [],
      };

      const points: PointOfInterest[] = [
        {
          id: 1,
          name: "Point A",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          expectedInstall: new Date().toISOString(),
          expectedRemove: undefined,
        },
      ];

      const result = getEventStatus(event, points);

      expect(result?.color).toBe("rgba(255, 0, 0, 0.3)");
      expect(result?.message).toBe("Date de dépose toujours pas prévue");
    });

    it("should detect unscheduled remove for event within 1 day with valid install", () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const event: Event = {
        id: 1,
        title: "Event 1",
        startDate: tomorrow.toISOString(),
        geometries: [],
      };

      const points: PointOfInterest[] = [
        {
          id: 1,
          name: "Point A",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          expectedInstall: yesterday.toISOString(), // Install prévu (date réelle)
          expectedRemove: undefined, // Pas de date de dépose prévue
        },
      ];

      const result = getEventStatus(event, points);

      expect(result?.color).toBe("rgba(255, 0, 0, 0.3)");
      expect(result?.message).toBe("Date de dépose toujours pas prévue");
      expect(result?.needsButton).toBe(false);
    });
  });

  describe("getPointStatus", () => {
    it("should return null when point has no associated event", () => {
      const point: PointOfInterest = {
        id: 1,
        name: "Point A",
        lat: 48.5,
        lon: 7.5,
        geometryId: 999, // Géométrie inexistante
      };

      const result = getPointStatus(point, []);

      expect(result).toBeNull();
    });

    it("should return null when event has no start date", () => {
      const point: PointOfInterest = {
        id: 1,
        name: "Point A",
        lat: 48.5,
        lon: 7.5,
        geometryId: 1,
      };

      const events: Event[] = [
        {
          id: 1,
          title: "Event 1",
          geometries: [
            {
              id: 1,
              type: "zone",
              points: [point],
            },
          ],
        },
      ];

      const result = getPointStatus(point, events);

      expect(result).toBeNull();
    });

    it("should detect unscheduled install within 3 days of event", () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 2);

      const point: PointOfInterest = {
        id: 1,
        name: "Point A",
        lat: 48.5,
        lon: 7.5,
        geometryId: 1,
        expectedInstall: undefined,
      };

      const events: Event[] = [
        {
          id: 1,
          title: "Event 1",
          startDate: tomorrow.toISOString(),
          geometries: [
            {
              id: 1,
              type: "zone",
              points: [point],
            },
          ],
        },
      ];

      const result = getPointStatus(point, events);

      expect(result?.color).toBe("rgba(255, 0, 0, 0.7)");
      expect(result?.message).toBe("Date de pose toujours pas prévue");
    });

    it("should detect unscheduled remove within 1 day of event", () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const point: PointOfInterest = {
        id: 1,
        name: "Point A",
        lat: 48.5,
        lon: 7.5,
        geometryId: 1,
        expectedInstall: new Date().toISOString(),
        expectedRemove: undefined,
      };

      const events: Event[] = [
        {
          id: 1,
          title: "Event 1",
          startDate: tomorrow.toISOString(),
          geometries: [
            {
              id: 1,
              type: "zone",
              points: [point],
            },
          ],
        },
      ];

      const result = getPointStatus(point, events);

      expect(result?.color).toBe("rgba(255, 0, 0, 0.7)");
      expect(result?.message).toBe("Date de dépose toujours pas prévue");
    });

    it("should return null when install is scheduled and event is far", () => {
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);

      const point: PointOfInterest = {
        id: 1,
        name: "Point A",
        lat: 48.5,
        lon: 7.5,
        geometryId: 1,
        expectedInstall: nextWeek.toISOString(),
      };

      const events: Event[] = [
        {
          id: 1,
          title: "Event 1",
          startDate: nextWeek.toISOString(),
          geometries: [
            {
              id: 1,
              type: "zone",
              points: [point],
            },
          ],
        },
      ];

      const result = getPointStatus(point, events);

      expect(result).toBeNull();
    });

    it("should handle validated install date", () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const point: PointOfInterest = {
        id: 1,
        name: "Point A",
        lat: 48.5,
        lon: 7.5,
        geometryId: 1,
        expectedInstall: `${VALIDATED_DATE}T00:00:00.000Z`,
      };

      const events: Event[] = [
        {
          id: 1,
          title: "Event 1",
          startDate: tomorrow.toISOString(),
          geometries: [
            {
              id: 1,
              type: "zone",
              points: [point],
            },
          ],
        },
      ];

      const result = getPointStatus(point, events);

      expect(result?.message).toBe("Date de pose toujours pas prévue");
    });
  });

  describe("getDaysUntil", () => {
    it("should return formatted days until date", () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const result = getDaysUntil(tomorrow.toISOString());

      expect(result).toContain("dans");
      expect(result).toContain("jour");
    });

    it("should return 'Date non définie' for undefined date", () => {
      const result = getDaysUntil(undefined);

      expect(result).toBe("Date non définie");
    });

    it("should handle past dates", () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const result = getDaysUntil(yesterday.toISOString());

      expect(result).toContain("il y a");
    });
  });

  describe("formatDateTime", () => {
    it("should format date correctly", () => {
      const date = "2025-12-25T10:30:00.000Z";

      const result = formatDateTime(date);

      expect(result).toMatch(/25\/12\/2025/);
    });

    it("should return 'Date non définie' for undefined", () => {
      const result = formatDateTime(undefined);

      expect(result).toBe("Date non définie");
    });
  });

  describe("isDateOverdue", () => {
    it("should return true for past dates", () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const result = isDateOverdue(yesterday.toISOString());

      expect(result).toBe(true);
    });

    it("should return false for future dates", () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const result = isDateOverdue(tomorrow.toISOString());

      expect(result).toBe(false);
    });

    it("should return false for undefined", () => {
      const result = isDateOverdue(undefined);

      expect(result).toBe(false);
    });
  });

  describe("getEventPoints", () => {
    it("should return all points from event geometries", () => {
      const event: Event = {
        id: 1,
        title: "Event 1",
        geometries: [
          {
            id: 1,
            type: "zone",
            points: [
              {
                id: 1,
                name: "Point A",
                lat: 48.5,
                lon: 7.5,
                geometryId: 1,
              },
              {
                id: 2,
                name: "Point B",
                lat: 48.6,
                lon: 7.6,
                geometryId: 1,
              },
            ],
          },
          {
            id: 2,
            type: "parcours",
            points: [
              {
                id: 3,
                name: "Point C",
                lat: 48.7,
                lon: 7.7,
                geometryId: 2,
              },
            ],
          },
        ],
      };

      const result = getEventPoints(event);

      expect(result).toHaveLength(3);
      expect(result[0].id).toBe(1);
      expect(result[1].id).toBe(2);
      expect(result[2].id).toBe(3);
    });

    it("should return empty array when no geometries", () => {
      const event: Event = {
        id: 1,
        title: "Event 1",
        geometries: undefined,
      };

      const result = getEventPoints(event);

      expect(result).toHaveLength(0);
    });

    it("should handle geometries without points", () => {
      const event: Event = {
        id: 1,
        title: "Event 1",
        geometries: [
          {
            id: 1,
            type: "zone",
            points: [],
          },
        ],
      };

      const result = getEventPoints(event);

      expect(result).toHaveLength(0);
    });

    it("should filter past event points with expectedRemove", () => {
      const points: PointOfInterest[] = [
        {
          id: 1,
          name: "Point A",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          eventId: 1,
          expectedRemove: "2026-02-01T00:00:00.000Z",
        },
      ];

      const events: Event[] = [
        {
          id: 1,
          title: "Past Event",
          startDate: "2025-12-01T00:00:00.000Z",
          endDate: "2025-12-05T00:00:00.000Z",
          geometries: [
            {
              id: 1,
              type: "zone",
              points: [
                {
                  id: 1,
                  name: "Point A",
                  lat: 48.5,
                  lon: 7.5,
                  geometryId: 1,
                  eventId: 1,
                  expectedRemove: "2026-02-01T00:00:00.000Z",
                },
              ],
            },
          ],
        },
      ];

      const result = filterRemovePoints(points, events);

      // Point devrait être filtré car événement passé et dépose prévue
      expect(result).toHaveLength(0);
    });

    it("should keep points from ongoing events even with expectedRemove", () => {
      const points: PointOfInterest[] = [
        {
          id: 1,
          name: "Point A",
          lat: 48.5,
          lon: 7.5,
          geometryId: 1,
          eventId: 1,
          expectedRemove: "2026-02-01T00:00:00.000Z",
        },
      ];

      const events: Event[] = [
        {
          id: 1,
          title: "Future Event",
          startDate: "2026-06-01T00:00:00.000Z",
          endDate: "2026-06-05T00:00:00.000Z",
          geometries: [
            {
              id: 1,
              type: "zone",
              points: [
                {
                  id: 1,
                  name: "Point A",
                  lat: 48.5,
                  lon: 7.5,
                  geometryId: 1,
                  eventId: 1,
                  expectedRemove: "2026-02-01T00:00:00.000Z",
                },
              ],
            },
          ],
        },
      ];

      const result = filterRemovePoints(points, events);

      // Point devrait être conservé car événement futur
      expect(result).toHaveLength(1);
    });
  });
});
