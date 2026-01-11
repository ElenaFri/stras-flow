import { describe, it, expect, vi, beforeEach } from "vitest";
import { loader, clientLoader } from "~/routes/securityCalendar";
import { redirect } from "react-router";

describe("securityCalendar route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("loader", () => {
    it("should fetch events, points and equipments", async () => {
      const mockEvents = [
        { id: 1, title: "Event 1", startDate: "2024-01-01" },
      ];
      const mockPoints = [
        { id: 1, name: "Point 1", geometryId: 1, equipments: [] },
      ];
      const mockEquipments = [{ id: 1, name: "Equip 1", poiId: 1 }];
      const mockTeams = [{ id: 1, name: "Équipe A" }];
      const mockPlannings = [{ id: 1, teamId: 1, equipmentId: 1 }];

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockEvents,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockPoints,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockEquipments,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTeams,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockPlannings,
        });

      const result = await loader();

      expect(result.events).toEqual(mockEvents);
      expect(result.teams).toEqual(mockTeams);
      expect(result.allPoints[0].equipments).toEqual([
        { id: 1, name: "Equip 1", poiId: 1 },
      ]);
    });

    it("should throw error if fetch fails", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
      });

      await expect(loader()).rejects.toThrow(
        "Erreur lors du chargement des données"
      );
    });
  });

  describe("clientLoader", () => {
    it("should redirect if not authenticated", async () => {
      vi.stubGlobal("sessionStorage", {
        getItem: vi.fn().mockReturnValue(null),
      });

      const serverLoader = vi.fn();

      await expect(
        clientLoader({ serverLoader } as any)
      ).rejects.toThrow();
    });

    it("should call serverLoader if authenticated", async () => {
      vi.stubGlobal("sessionStorage", {
        getItem: vi.fn().mockReturnValue("true"),
      });

      const mockData = { events: [], allPoints: [] };
      const serverLoader = vi.fn().mockResolvedValue(mockData);

      const result = await clientLoader({ serverLoader } as any);

      expect(serverLoader).toHaveBeenCalled();
      expect(result).toEqual(mockData);
    });
  });
});
