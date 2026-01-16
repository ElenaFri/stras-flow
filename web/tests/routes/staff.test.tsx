import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router";
import StaffPage, { loader, clientLoader, type Team, type User } from "~/routes/staff";

// Mock des dépendances
vi.mock("~/components/map/constants", () => ({
  API_BASE_URL: "http://localhost:4000/api",
}));

vi.mock("~/components/map/SideMenu", () => ({
  SideMenu: ({ isExpanded }: { isExpanded: boolean }) => (
    <div data-testid="side-menu">{isExpanded ? "expanded" : "collapsed"}</div>
  ),
}));

vi.mock("~/components/staff/TeamCard", () => ({
  TeamCard: ({ team, onDelete }: { team: Team; onDelete: () => void }) => (
    <div data-testid={`team-${team.id}`}>
      <span>{team.name}</span>
      <button onClick={onDelete}>Delete</button>
    </div>
  ),
}));

vi.mock("~/components/shared/EventHeader", () => ({
  EventHeader: ({ color }: { color: string }) => (
    <div data-testid="event-header" data-color={color}>
      Event Header
    </div>
  ),
}));

vi.mock("~/components/staff/CreateTeamModal", () => ({
  CreateTeamModal: ({ onClose }: { onClose: () => void }) => (
    <div data-testid="create-team-modal">
      <button onClick={onClose}>Close</button>
    </div>
  ),
}));

describe("Staff Route", () => {
  const mockTeams: Team[] = [
    {
      id: 1,
      number: 1,
      name: "Équipe Alpha",
      users: [
        {
          id: 1,
          firstName: "Jean",
          lastName: "Dupont",
          email: "jean@example.com",
        },
      ],
      eventId: 1,
    },
    {
      id: 2,
      number: 2,
      name: "Équipe Beta",
      users: [],
      eventId: 1,
    },
  ];

  const mockUsers: User[] = [
    {
      id: 1,
      firstName: "Jean",
      lastName: "Dupont",
      email: "jean@example.com",
    },
    {
      id: 2,
      firstName: "Marie",
      lastName: "Martin",
      email: "marie@example.com",
    },
  ];

  beforeEach(() => {
    vi.resetAllMocks();
    global.fetch = vi.fn();
    vi.stubGlobal("sessionStorage", {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
    });
  });

  describe("loader", () => {
    it("should fetch teams and users", async () => {
      (global.fetch as any)
        // teams
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTeams,
        })
        // users
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockUsers,
        })
        // events
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [{ id: 1, title: "Event 1" }],
        })
        // plannings pour équipe 1
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [],
        })
        // plannings pour équipe 2
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [],
        });

      const result = await loader();

      expect(result.teams).toEqual(mockTeams);
      expect(result.allUsers).toEqual(mockUsers);
      expect(global.fetch).toHaveBeenCalledWith(
        "http://localhost:4000/api/teams",
      );
      expect(global.fetch).toHaveBeenCalledWith(
        "http://localhost:4000/api/users",
      );
    });

    it("should throw error when teams fetch fails", async () => {
      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
      });

      await expect(loader()).rejects.toThrow(
        "Erreur lors du chargement des données",
      );
    });

    it("should throw error when users fetch fails", async () => {
      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockTeams,
        })
        .mockResolvedValueOnce({
          ok: false,
        });

      await expect(loader()).rejects.toThrow(
        "Erreur lors du chargement des données",
      );
    });
  });

  describe("clientLoader", () => {
    it("should redirect if not authenticated", async () => {
      const mockServerLoader = vi.fn();
      (sessionStorage.getItem as any).mockReturnValue(null);

      await expect(
        clientLoader({ serverLoader: mockServerLoader }),
      ).rejects.toThrow();
    });

    it("should return all data when no event is selected", async () => {
      const mockData = { teams: mockTeams, allUsers: mockUsers };
      const mockServerLoader = vi.fn().mockResolvedValue(mockData);
      (sessionStorage.getItem as any)
        .mockReturnValueOnce("true") // authenticated
        .mockReturnValueOnce(null); // selectedEventId

      const result = await clientLoader({ serverLoader: mockServerLoader });

      expect(result).toEqual(mockData);
    });

    it("should filter teams by selected event", async () => {
      const mockData = { teams: mockTeams, allUsers: mockUsers };
      const mockServerLoader = vi.fn().mockResolvedValue(mockData);
      (sessionStorage.getItem as any)
        .mockReturnValueOnce("true") // authenticated
        .mockReturnValueOnce("1"); // selectedEventId

      const result = await clientLoader({ serverLoader: mockServerLoader });

      expect(result.teams).toHaveLength(2);
      expect(result.teams.every((t) => t.eventId === 1)).toBe(true);
    });

    it("should filter out teams without matching eventId", async () => {
      const mixedTeams = [
        ...mockTeams,
        {
          id: 3,
          number: 3,
          name: "Équipe Gamma",
          users: [],
          eventId: 2,
        },
      ];
      const mockData = { teams: mixedTeams, allUsers: mockUsers };
      const mockServerLoader = vi.fn().mockResolvedValue(mockData);
      (sessionStorage.getItem as any)
        .mockReturnValueOnce("true") // authenticated
        .mockReturnValueOnce("1"); // selectedEventId

      const result = await clientLoader({ serverLoader: mockServerLoader });

      expect(result.teams).toHaveLength(2);
      expect(result.teams.find((t) => t.id === 3)).toBeUndefined();
    });
  });

  describe("StaffPage Component", () => {
    const renderStaffPage = (loaderData = { teams: mockTeams, allUsers: mockUsers }) => {
      return render(
        <BrowserRouter>
          <StaffPage
            loaderData={loaderData}
            params={{}}
            actionData={undefined}
            matches={[]}
          />
        </BrowserRouter>,
      );
    };

    it("should render teams", () => {
      renderStaffPage();

      expect(screen.getByTestId("team-1")).toBeInTheDocument();
      expect(screen.getByTestId("team-2")).toBeInTheDocument();
      expect(screen.getByText("Équipe Alpha")).toBeInTheDocument();
      expect(screen.getByText("Équipe Beta")).toBeInTheDocument();
    });

    it("should render EventHeader with correct color", () => {
      renderStaffPage();

      const header = screen.getByTestId("event-header");
      expect(header).toBeInTheDocument();
      expect(header).toHaveAttribute("data-color", "violet");
    });

    it("should render empty state when no teams", () => {
      renderStaffPage({ teams: [], allUsers: mockUsers });

      expect(screen.queryByTestId("team-1")).not.toBeInTheDocument();
    });

    it("should handle teams with multiple users", () => {
      const teamsWithUsers: Team[] = [
        {
          id: 1,
          number: 1,
          name: "Équipe Full",
          users: mockUsers,
          eventId: 1,
        },
      ];

      renderStaffPage({ teams: teamsWithUsers, allUsers: mockUsers });

      expect(screen.getByTestId("team-1")).toBeInTheDocument();
    });

    it("should render SideMenu", () => {
      renderStaffPage();

      expect(screen.getByTestId("side-menu")).toBeInTheDocument();
    });
  });

  describe("Team filtering", () => {
    it("should handle teams without eventId", async () => {
      const teamsWithoutEvent: Team[] = [
        {
          id: 1,
          number: 1,
          name: "Équipe Sans Event",
          users: [],
        },
      ];
      const mockData = { teams: teamsWithoutEvent, allUsers: mockUsers };
      const mockServerLoader = vi.fn().mockResolvedValue(mockData);
      (sessionStorage.getItem as any)
        .mockReturnValueOnce("true")
        .mockReturnValueOnce("1");

      const result = await clientLoader({ serverLoader: mockServerLoader });

      expect(result.teams).toHaveLength(0);
    });

    it("should parse eventId as integer", async () => {
      const mockData = { teams: mockTeams, allUsers: mockUsers };
      const mockServerLoader = vi.fn().mockResolvedValue(mockData);
      (sessionStorage.getItem as any)
        .mockReturnValueOnce("true")
        .mockReturnValueOnce("1"); // String "1"

      const result = await clientLoader({ serverLoader: mockServerLoader });

      expect(result.teams.every((t) => t.eventId === 1)).toBe(true);
    });
  });
});
