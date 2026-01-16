import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { loader, action } from "~/routes/staffAddMemberToTeam.$teamId";
import AddMemberModal from "~/routes/staffAddMemberToTeam.$teamId";

const mockNavigate = vi.fn();

// Mock dependencies
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("~/components/common/DraggableModal", () => ({
  DraggableModal: ({ children, isOpen, onClose, title }: any) => (
    <div data-testid="draggable-modal">
      <div data-testid="modal-title">{title}</div>
      <button onClick={onClose} data-testid="modal-close">
        Close
      </button>
      {children}
    </div>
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
      // The available-users endpoint already returns filtered users
      const mockAvailableUsers = [
        { id: 2, firstName: "Jane", lastName: "Smith" },
      ];

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTeam,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockAvailableUsers,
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
      // The available-users endpoint already filters, so mock the filtered response
      const mockAvailableUsers = [{ id: 3 }];

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTeam,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockAvailableUsers,
        });

      const params = { teamId: "1" };
      const result = await loader({ params } as any);

      expect(result.availableUsers.length).toBe(1);
      expect(result.availableUsers[0].id).toBe(3);
    });
  });

  describe("action", () => {
    it("should add member to team successfully", async () => {
      const formData = new FormData();
      formData.append("userIds", "1");

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
      });

      const result = await action({
        request: { formData: async () => formData } as any,
        params: { teamId: "1" },
      } as any);

      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/teams/1/members"),
        expect.objectContaining({ method: "POST" })
      );
    });

    it("should return error if no users selected", async () => {
      const formData = new FormData();

      const result = await action({
        request: { formData: async () => formData } as any,
        params: { teamId: "1" },
      } as any);

      expect(result.error).toBe("Veuillez sélectionner au moins un utilisateur");
    });

    it("should handle fetch error", async () => {
      const formData = new FormData();
      formData.append("userIds", "1");

      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: "Erreur lors de l'ajout d'un agent" }),
      });

      const result = await action({
        request: { formData: async () => formData } as any,
        params: { teamId: "1" },
      } as any);

      expect(result.error).toBe("Erreur lors de l'ajout d'un agent");
    });

    it("should add multiple users sequentially", async () => {
      const formData = new FormData();
      formData.append("userIds", "1");
      formData.append("userIds", "2");

      (global.fetch as any)
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce({ ok: true });

      const result = await action({
        request: { formData: async () => formData } as any,
        params: { teamId: "1" },
      } as any);

      expect(result.success).toBe(true);
      expect(global.fetch).toHaveBeenCalledTimes(2);
    });
  });

  describe("AddMemberModal component", () => {
    const mockLoaderData = {
      team: {
        id: 1,
        number: 1,
        name: "Team Alpha",
        users: [],
      },
      availableUsers: [
        { id: 1, firstName: "John", lastName: "Doe", phone: "0123456789" },
        { id: 2, firstName: "Jane", lastName: "Smith" },
      ],
    };

    it("should render modal with team name", () => {
      render(
        <AddMemberModal
          loaderData={mockLoaderData}
          params={{ teamId: "1" }}
        />
      );
      expect(screen.getByTestId("modal-title")).toHaveTextContent(
        "Ajouter des agents à Team Alpha"
      );
    });

    it("should display available users", () => {
      render(
        <AddMemberModal
          loaderData={mockLoaderData}
          params={{ teamId: "1" }}
        />
      );
      expect(screen.getByText(/DOE John/)).toBeInTheDocument();
      expect(screen.getByText(/SMITH Jane/)).toBeInTheDocument();
    });

    it("should display user phone when available", () => {
      render(
        <AddMemberModal
          loaderData={mockLoaderData}
          params={{ teamId: "1" }}
        />
      );
      expect(screen.getByText("0123456789")).toBeInTheDocument();
    });

    it("should navigate back on close", () => {
      render(
        <AddMemberModal
          loaderData={mockLoaderData}
          params={{ teamId: "1" }}
        />
      );
      fireEvent.click(screen.getByTestId("modal-close"));
      expect(mockNavigate).toHaveBeenCalledWith("/staff?expanded=1");
    });

    it("should toggle user selection on checkbox click", () => {
      render(
        <AddMemberModal
          loaderData={mockLoaderData}
          params={{ teamId: "1" }}
        />
      );
      const checkbox = screen.getAllByRole("checkbox")[0];
      expect(checkbox).not.toBeChecked();

      fireEvent.click(checkbox);
      expect(checkbox).toBeChecked();

      fireEvent.click(checkbox);
      expect(checkbox).not.toBeChecked();
    });

    it("should show error message when actionData contains error", () => {
      render(
        <AddMemberModal
          loaderData={mockLoaderData}
          actionData={{ error: "Erreur lors de l'ajout des agents" }}
          params={{ teamId: "1" }}
        />
      );
      expect(
        screen.getByText("Erreur lors de l'ajout des agents")
      ).toBeInTheDocument();
    });

    it("should navigate back on success", () => {
      render(
        <AddMemberModal
          loaderData={mockLoaderData}
          actionData={{ success: true }}
          params={{ teamId: "1" }}
        />
      );
      expect(mockNavigate).toHaveBeenCalledWith("/staff?expanded=1");
    });

    it("should show message when no users available", () => {
      render(
        <AddMemberModal
          loaderData={{ ...mockLoaderData, availableUsers: [] }}
          params={{ teamId: "1" }}
        />
      );
      expect(screen.getByText("Aucun agent disponible")).toBeInTheDocument();
    });

    it("should sort users by last name", () => {
      const loaderData = {
        team: mockLoaderData.team,
        availableUsers: [
          { id: 1, firstName: "Alice", lastName: "Zulu" },
          { id: 2, firstName: "Bob", lastName: "Alpha" },
        ],
      };
      render(
        <AddMemberModal loaderData={loaderData} params={{ teamId: "1" }} />
      );
      const labels = screen.getAllByRole("checkbox");
      expect(labels[0]).toHaveAttribute("value", "2");
      expect(labels[1]).toHaveAttribute("value", "1");
    });
  });
});
