import { describe, it, expect, vi, beforeEach } from "vitest";
import { assignEquipmentToTeam } from "~/utils/teamAssignment";

describe("teamAssignment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("assignEquipmentToTeam", () => {
    const mockPlannings = [
      {
        id: 1,
        teamId: 1,
        actions: [
          {
            id: 101,
            equipmentId: 5,
            type: "INSTALL" as const,
            at: "2026-02-01T10:00:00.000Z",
          },
        ],
      },
    ];

    it("should create new assignment when equipment is not assigned", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      });

      const result = await assignEquipmentToTeam(
        10,
        2,
        "INSTALL",
        "2026-02-01T10:00:00.000Z",
        mockPlannings
      );

      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalledTimes(1);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/assignments/team/2"),
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            equipments: [
              {
                equipmentId: 10,
                installAt: "2026-02-01T10:00:00.000Z",
              },
            ],
          }),
        })
      );
    });

    it("should delete old assignment and create new one when equipment is already assigned", async () => {
      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({}),
        });

      const result = await assignEquipmentToTeam(
        5,
        2,
        "INSTALL",
        "2026-02-01T10:00:00.000Z",
        mockPlannings
      );

      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalledTimes(2);
      
      // First call: DELETE old assignment
      expect(global.fetch).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining("/actions/101"),
        expect.objectContaining({
          method: "DELETE",
        })
      );

      // Second call: POST new assignment
      expect(global.fetch).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining("/assignments/team/2"),
        expect.objectContaining({
          method: "POST",
        })
      );
    });

    it("should handle REMOVE action type", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      });

      const result = await assignEquipmentToTeam(
        10,
        2,
        "REMOVE",
        "2026-02-05T16:00:00.000Z",
        mockPlannings
      );

      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/assignments/team/2"),
        expect.objectContaining({
          body: JSON.stringify({
            equipments: [
              {
                equipmentId: 10,
                removeAt: "2026-02-05T16:00:00.000Z",
              },
            ],
          }),
        })
      );
    });

    it("should return error when delete fails", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
      });

      const result = await assignEquipmentToTeam(
        5,
        2,
        "INSTALL",
        "2026-02-01T10:00:00.000Z",
        mockPlannings
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe(
        "Erreur lors de la désassignation de l'équipe précédente"
      );
    });

    it("should return error when assignment fails", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: "Team not found" }),
      });

      const result = await assignEquipmentToTeam(
        10,
        999,
        "INSTALL",
        "2026-02-01T10:00:00.000Z",
        mockPlannings
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe("Team not found");
    });

    it("should handle network errors", async () => {
      (global.fetch as any).mockRejectedValueOnce(new Error("Network error"));

      const result = await assignEquipmentToTeam(
        10,
        2,
        "INSTALL",
        "2026-02-01T10:00:00.000Z",
        mockPlannings
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe("Erreur lors de l'assignation");
    });
  });
});
