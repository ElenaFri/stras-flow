import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { loader, action } from "~/routes/staffAddMemberToTeam.$teamId";

// Mock dependencies
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: vi.fn(() => vi.fn()),
  };
});

vi.mock("~/components/common/DraggableModal", () => ({
  DraggableModal: ({ children }: any) => (
    <div data-testid="draggable-modal">{children}</div>
  ),
}));

describe("staffAddMemberToTeam.$teamId.tsx", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe("loader", () => {
    it("should fetch team and available users", async () => {
      const mockTeam = {
        id: 1,
        number: 1,
        name: "Team 1",
        users: [{ id: 1, firstName: "John", lastName: "Doe" }],
      };
      const mockUsers = [
        { id: 1, firstName: "John", lastName: "Doe" },
        { id: 2, firstName: "Jane", lastName: "Smith" },
      ];

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTeam,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockUsers,
        });

      const params = { teamId: "1" };
      const result = await loader({ params } as any);

      expect(result).toHaveProperty("team");
      expect(result).toHaveProperty("availableUsers");
      expect(result.team).toEqual(mockTeam);
      expect(result.availableUsers.length).toBe(1);
      expect(result.availableUsers[0].id).toBe(2);
    });

    it("should throw error if team fetch fails", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
      });

      const params = { teamId: "1" };
      await expect(loader({ params } as any)).rejects.toThrow();
    });

    it("should filter out users already in team", async () => {
      const mockTeam = {
        id: 1,
        users: [{ id: 1 }, { id: 2 }],
      };
      const mockUsers = [{ id: 1 }, { id: 2 }, { id: 3 }];

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTeam,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockUsers,
        });

      const params = { teamId: "1" };
      const result = await loader({ params } as any);

      expect(result.availableUsers.length).toBe(1);
      expect(result.availableUsers[0].id).toBe(3);
    });
  });

  describe("action", () => {
    it("should be defined", () => {
      expect(action).toBeDefined();
      expect(typeof action).toBe("function");
    });
  });
});
