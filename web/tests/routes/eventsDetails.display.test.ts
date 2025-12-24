import { describe, it, expect, vi, beforeEach } from "vitest";
import { loader, meta } from "../../app/routes/eventsDetails.$eventId";
import { API_BASE_URL } from "../../app/components/map/constants";

describe("eventsDetails.$eventId - Affichage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("Meta tags", () => {
    it("retourne le titre avec le nom de l'événement", () => {
      const result = meta({
        data: {
          event: {
            id: 1,
            title: "Festival d'été",
            startDate: "2025-07-01",
            endDate: "2025-07-03",
          },
        },
      } as any);

      expect(result[0].title).toBe("Festival d'été - Stras' Flow");
    });

    it("retourne un titre par défaut sans événement", () => {
      const result = meta({ data: null } as any);
      expect(result[0].title).toBe("Événement - Stras' Flow");
    });

    it("inclut une description", () => {
      const result = meta({
        data: {
          event: {
            id: 1,
            title: "Test",
            startDate: "2025-01-01",
            endDate: "2025-01-02",
          },
        },
      } as any);

      expect(result[1]).toEqual({
        name: "description",
        content: "Détails de l'événement",
      });
    });
  });

  describe("Loader - Chargement des données", () => {
    it("charge les données de l'événement", async () => {
      const mockEvent = {
        id: 1,
        title: "Concert",
        startDate: "2025-06-15",
        endDate: "2025-06-16",
        teams: [],
        geometries: [],
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      const result = await loader({ params: { eventId: "1" } } as any);

      expect(result.event).toEqual(mockEvent);
      expect(global.fetch).toHaveBeenCalledWith(`${API_BASE_URL}/events/1`);
    });

    it("charge les équipements en parallèle", async () => {
      const mockEvent = {
        id: 1,
        title: "Test",
        startDate: "2025-01-01",
        endDate: "2025-01-02",
        teams: [],
        geometries: [],
      };
      const mockEquipments = [
        { id: 1, name: "Barrière", poiId: 10 },
        { id: 2, name: "Table", poiId: 11 },
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEquipments,
      });

      const result = await loader({ params: { eventId: "1" } } as any);

      expect(global.fetch).toHaveBeenCalledWith(`${API_BASE_URL}/equipments`);
      expect(result.equipments).toBeDefined();
    });

    it("extrait les POIs des géométries", async () => {
      const mockEvent = {
        id: 1,
        title: "Event",
        startDate: "2025-01-01",
        endDate: "2025-01-02",
        teams: [],
        geometries: [
          {
            id: 100,
            points: [
              { id: 10, name: "POI 1", lat: 48.58, lon: 7.75 },
              { id: 11, name: "POI 2", lat: 48.59, lon: 7.76 },
            ],
          },
          {
            id: 101,
            points: [{ id: 12, name: "POI 3", lat: 48.6, lon: 7.77 }],
          },
        ],
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      const result = await loader({ params: { eventId: "1" } } as any);

      expect(result.pois).toHaveLength(3);
      expect(result.pois[0].name).toBe("POI 1");
      expect(result.pois[2].name).toBe("POI 3");
    });

    it("filtre les équipements par POIs de l'événement", async () => {
      const mockEvent = {
        id: 1,
        title: "Event",
        startDate: "2025-01-01",
        endDate: "2025-01-02",
        teams: [],
        geometries: [
          {
            id: 100,
            points: [
              { id: 10, name: "POI 1", lat: 48.58, lon: 7.75 },
              { id: 11, name: "POI 2", lat: 48.59, lon: 7.76 },
            ],
          },
        ],
      };

      const allEquipments = [
        { id: 1, name: "Barrière", poiId: 10 }, // Dans event
        { id: 2, name: "Table", poiId: 11 }, // Dans event
        { id: 3, name: "Chaise", poiId: 99 }, // PAS dans event
      ];

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => allEquipments,
      });

      const result = await loader({ params: { eventId: "1" } } as any);

      expect(result.equipments).toHaveLength(2);
      expect(result.equipments.map((e: any) => e.id)).toEqual([1, 2]);
    });

    it("gère les géométries vides", async () => {
      const mockEvent = {
        id: 1,
        title: "Event",
        startDate: "2025-01-01",
        endDate: "2025-01-02",
        teams: [],
        geometries: [],
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      const result = await loader({ params: { eventId: "1" } } as any);

      expect(result.pois).toEqual([]);
      expect(result.equipments).toEqual([]);
    });

    it("gère les POIs manquants dans les géométries", async () => {
      const mockEvent = {
        id: 1,
        title: "Event",
        startDate: "2025-01-01",
        endDate: "2025-01-02",
        teams: [],
        geometries: [
          { id: 100 }, // pas de points
          { id: 101, points: null as any },
        ],
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      const result = await loader({ params: { eventId: "1" } } as any);

      expect(result.pois).toEqual([]);
    });

    it("initialise teams vide si absent", async () => {
      const mockEvent = {
        id: 1,
        title: "Event",
        startDate: "2025-01-01",
        endDate: "2025-01-02",
        geometries: [],
        // teams manquant
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      const result = await loader({ params: { eventId: "1" } } as any);

      expect(result.event.teams).toEqual([]);
    });
  });

  describe("Gestion des erreurs", () => {
    it("lance une erreur si événement non trouvé", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      await expect(
        loader({ params: { eventId: "999" } } as any)
      ).rejects.toThrow("Événement non trouvé");
    });

    it("gère l'échec de chargement des équipements", async () => {
      const mockEvent = {
        id: 1,
        title: "Event",
        startDate: "2025-01-01",
        endDate: "2025-01-02",
        teams: [],
        geometries: [],
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });
      (global.fetch as any).mockResolvedValueOnce({
        ok: false, // Échec équipements
      });

      const result = await loader({ params: { eventId: "1" } } as any);

      // L'événement doit quand même être chargé
      expect(result.event).toEqual(mockEvent);
      // Equipments par défaut vide
      expect(result.equipments).toEqual([]);
    });

    it("utilise le bon eventId depuis les params", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: 42,
          title: "Test",
          startDate: "2025-01-01",
          endDate: "2025-01-02",
          teams: [],
          geometries: [],
        }),
      });
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      await loader({ params: { eventId: "42" } } as any);

      expect(global.fetch).toHaveBeenCalledWith(`${API_BASE_URL}/events/42`);
    });
  });

  describe("Structure des données", () => {
    it("retourne la structure complète", async () => {
      const mockEvent = {
        id: 1,
        title: "Event",
        startDate: "2025-01-01",
        endDate: "2025-01-02",
        teams: [{ id: 1, number: 1, name: "Team A", users: [] }],
        geometries: [
          { id: 100, points: [{ id: 10, name: "POI", lat: 48.5, lon: 7.7 }] },
        ],
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [{ id: 1, poiId: 10 }],
      });

      const result = await loader({ params: { eventId: "1" } } as any);

      expect(result).toHaveProperty("event");
      expect(result).toHaveProperty("pois");
      expect(result).toHaveProperty("equipments");
    });

    it("preserve toutes les propriétés de l'événement", async () => {
      const mockEvent = {
        id: 1,
        title: "Grand Concert",
        startDate: "2025-06-15T10:00:00Z",
        endDate: "2025-06-16T23:00:00Z",
        teams: [],
        geometries: [],
        description: "Un super événement", // Propriété extra
        location: "Strasbourg",
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvent,
      });
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      const result = await loader({ params: { eventId: "1" } } as any);

      expect(result.event.title).toBe("Grand Concert");
      expect(result.event.startDate).toBe("2025-06-15T10:00:00Z");
      expect(result.event.endDate).toBe("2025-06-16T23:00:00Z");
    });
  });
});
