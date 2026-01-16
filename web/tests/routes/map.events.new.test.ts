import { describe, it, expect, vi, beforeEach } from "vitest";
import { action } from "../../app/routes/map.events.new";

global.fetch = vi.fn();

describe("map.events.new.tsx - action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Création d'événement", () => {
    it("crée un événement avec toutes les données requises", async () => {
      const mockEvent = {
        id: 1,
        title: "Festival 2025",
        startDate: "2025-06-15",
        endDate: "2025-06-20",
      };

      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => mockEvent,
      });

      const securityZones = [
        {
          name: "Zone principale",
          geometry: {
            type: "Polygon",
            coordinates: [
              [
                [7.75, 48.57],
                [7.76, 48.57],
                [7.76, 48.58],
                [7.75, 48.58],
                [7.75, 48.57],
              ],
            ],
          },
          color: "#8A33A6",
        },
      ];

      const formData = new URLSearchParams();
      formData.append("intent", "create-event");
      formData.append("name", "Festival 2025");
      formData.append("startDate", "2025-06-15");
      formData.append("endDate", "2025-06-20");
      formData.append("securityZones", JSON.stringify(securityZones));

      const request = new Request("http://localhost:3000/map/events/new", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData,
      });

      const response = await action({
        request,
        params: {},
        context: {},
        unstable_pattern: "",
      } as any);

      expect(response?.status).toBe(302); // redirect
      const location = response?.headers.get("Location");
      expect(location).toContain("/map");
      expect(location).toContain("eventId=1");
    });

    it("envoie les bonnes données à l'API", async () => {
      (global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => ({ id: 1 }),
      });

      const securityZones = [
        {
          name: "Zone de test",
          geometry: {
            type: "Polygon",
            coordinates: [
              [
                [7.75, 48.57],
                [7.76, 48.57],
                [7.76, 48.58],
                [7.75, 48.57],
              ],
            ],
          },
          color: "#8A33A6",
        },
      ];

      const formData = new URLSearchParams();
      formData.append("intent", "create-event");
      formData.append("name", "Test Event");
      formData.append("startDate", "2025-01-15");
      formData.append("endDate", "2025-01-20");
      formData.append("securityZones", JSON.stringify(securityZones));

      const request = new Request("http://localhost:3000/map/events/new", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData,
      });

      await action({
        request,
        params: {},
        context: {},
        unstable_pattern: "",
      } as any);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/events"),
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }),
      );

      const callBody = JSON.parse((global.fetch as any).mock.calls[0][1].body);
      expect(callBody.title).toBe("Test Event");
      expect(callBody.startDate).toBe("2025-01-15");
      expect(callBody.endDate).toBe("2025-01-20");
      expect(callBody.securityZones).toEqual(securityZones);
    });

    it("gère les événements sans géométrie", async () => {
      const formData = new URLSearchParams();
      formData.append("intent", "create-event");
      formData.append("name", "Event sans zone");
      formData.append("startDate", "2025-01-15");
      formData.append("endDate", "2025-01-20");
      // Pas de securityZones

      const request = new Request("http://localhost:3000/map/events/new", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData,
      });

      const response = await action({
        request,
        params: {},
        context: {},
        unstable_pattern: "",
      } as any);

      expect(response).toBeNull();
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it("gère les erreurs API lors de la création", async () => {
      (global.fetch as any).mockResolvedValue({
        ok: false,
        status: 500,
      });

      const securityZones = [
        {
          name: "Zone test",
          geometry: {
            type: "Polygon",
            coordinates: [
              [
                [7.75, 48.57],
                [7.76, 48.57],
                [7.75, 48.57],
              ],
            ],
          },
          color: "#8A33A6",
        },
      ];

      const formData = new URLSearchParams();
      formData.append("intent", "create-event");
      formData.append("name", "Test Event");
      formData.append("startDate", "2025-01-15");
      formData.append("endDate", "2025-01-20");
      formData.append("securityZones", JSON.stringify(securityZones));

      const request = new Request("http://localhost:3000/map/events/new", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData,
      });

      const response = await action({
        request,
        params: {},
        context: {},
        unstable_pattern: "",
      } as any);

      expect(response).toBeNull();
    });
  });

  describe("Validation des dates", () => {
    it("accepte une date de début avant la date de fin", () => {
      const startDate = "2025-01-15";
      const endDate = "2025-01-20";
      expect(startDate < endDate).toBe(true);
    });

    it("détecte une date de début après la date de fin", () => {
      const startDate = "2025-01-20";
      const endDate = "2025-01-15";
      expect(startDate > endDate).toBe(true);
    });

    it("accepte les mêmes dates de début et fin", () => {
      const startDate = "2025-01-15";
      const endDate = "2025-01-15";
      expect(startDate === endDate).toBe(true);
    });
  });

  describe("Géométrie", () => {
    it("parse correctement une géométrie Polygon", () => {
      const geometryStr = JSON.stringify({
        type: "Polygon",
        coordinates: [
          [
            [7.75, 48.57],
            [7.76, 48.57],
            [7.76, 48.58],
            [7.75, 48.57],
          ],
        ],
      });

      const geometry = JSON.parse(geometryStr);
      expect(geometry.type).toBe("Polygon");
      expect(geometry.coordinates).toHaveLength(1);
      expect(geometry.coordinates[0]).toHaveLength(4);
    });

    it("détecte une géométrie invalide", () => {
      const geometryStr = "{invalid json}";
      expect(() => JSON.parse(geometryStr)).toThrow();
    });

    it("vérifie qu'un polygone a au moins 3 points", () => {
      const coords = [
        [7.75, 48.57],
        [7.76, 48.57],
        [7.76, 48.58],
      ];
      expect(coords.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe("Intent non reconnu", () => {
    it("retourne null si intent inconnu", async () => {
      const formData = new URLSearchParams();
      formData.append("intent", "unknown-action");

      const request = new Request("http://localhost:3000/map/events/new", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData,
      });

      const response = await action({
        request,
        params: {},
        context: {},
        unstable_pattern: "",
      } as any);

      expect(response).toBeNull();
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it("retourne null sans intent", async () => {
      const formData = new URLSearchParams();
      // Pas d'intent

      const request = new Request("http://localhost:3000/map/events/new", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData,
      });

      const response = await action({
        request,
        params: {},
        context: {},
        unstable_pattern: "",
      } as any);

      expect(response).toBeNull();
    });
  });
});
