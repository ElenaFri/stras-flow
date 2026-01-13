import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { loader, clientLoader } from "~/routes/securityCalendar";
import SecurityCalendarPage from "~/routes/securityCalendar";
import { assignEquipmentToTeam } from "~/utils/teamAssignment";
import { redirect } from "react-router";

// Mock de la fonction d'assignation
vi.mock("~/utils/teamAssignment", () => ({
  assignEquipmentToTeam: vi.fn(),
}));

vi.mock("~/utils/toast", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}));

// Mock des composants
vi.mock("~/components/map/SideMenu", () => ({
  SideMenu: ({ onExpandedChange }: any) => <div data-testid="side-menu">SideMenu</div>,
}));

vi.mock("~/components/shared/EventHeader", () => ({
  EventHeader: () => <div data-testid="event-header">EventHeader</div>,
}));

vi.mock("~/components/intervention/TeamSelector", () => ({
  TeamSelector: ({ teams, selectedTeam, onSelectTeam }: any) => (
    <select data-testid="team-selector" onChange={(e) => {
      const teamId = parseInt(e.target.value);
      const team = teams.find((t: any) => t.id === teamId);
      onSelectTeam(team || null);
    }}>
      <option value="">Toutes les équipes</option>
      {teams.map((team: any) => (
        <option key={team.id} value={team.id}>{team.name}</option>
      ))}
    </select>
  ),
}));

vi.mock("~/components/calendar/MapPreview", () => ({
  MapPreview: ({ equipment }: any) => (
    <div data-testid="map-preview">
      {equipment ? `Map: ${equipment.type.name}` : "No equipment"}
    </div>
  ),
}));

vi.mock("~/components/export/HiddenMapForPDF", () => ({
  HiddenMapForPDF: ({ onMapReady }: any) => {
    onMapReady?.({});
    return <div data-testid="hidden-map">HiddenMap</div>;
  },
}));

vi.mock("~/components/export/GeneratePDFPlanign", () => ({
  generatePlanningPDF: vi.fn(),
}));

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useRevalidator: () => ({ revalidate: vi.fn() }),
  };
});

describe("securityCalendar route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    vi.stubGlobal("sessionStorage", {
      getItem: vi.fn().mockReturnValue("1"),
      setItem: vi.fn(),
    });
  });

  describe("loader", () => {
    it("should fetch events, equipments, teams and plannings", async () => {
      const mockEvents = [
        { id: 1, title: "Event 1", startDate: "2024-01-01" },
      ];
      const mockEquipments = [
        { 
          id: 1, 
          typeId: 1, 
          eventId: 1,
          elements: 10,
          lat: 48.5734,
          lon: 7.7521,
          installAt: "2026-02-01T10:00:00.000Z",
          removeAt: "2026-02-05T16:00:00.000Z",
          type: { id: 1, name: "Barrière" }
        }
      ];
      const mockTeams = [{ id: 1, name: "Équipe A", eventId: 1 }];
      const mockPlannings = [{ 
        id: 1, 
        teamId: 1, 
        actions: [
          { id: 1, equipmentId: 1, type: "INSTALL", at: "2026-02-01T10:00:00.000Z" }
        ] 
      }];

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockEvents,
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
      expect(result.equipments).toEqual(mockEquipments);
      expect(result.teams).toEqual(mockTeams);
      expect(result.plannings).toEqual([mockPlannings[0]]);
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

      const mockData = { events: [], equipments: [], teams: [], plannings: [] };
      const serverLoader = vi.fn().mockResolvedValue(mockData);

      const result = await clientLoader({ serverLoader } as any);

      expect(serverLoader).toHaveBeenCalled();
      expect(result).toEqual(mockData);
    });
  });

  describe("SecurityCalendarPage component", () => {
    const mockLoaderData = {
      events: [{ id: 1, title: "Event 1", startDate: "2024-01-01" }],
      equipments: [
        {
          id: 1,
          typeId: 1,
          eventId: 1,
          elements: 10,
          elementLength: 2.5,
          lat: 48.5734,
          lon: 7.7521,
          installAt: "2026-02-01T10:00:00.000Z",
          removeAt: "2026-02-05T16:00:00.000Z",
          type: { id: 1, name: "Barrière" },
        },
      ],
      teams: [
        { id: 1, name: "Équipe Alpha", eventId: 1 },
        { id: 2, name: "Équipe Beta", eventId: 1 },
      ],
      plannings: [
        {
          id: 1,
          teamId: 1,
          actions: [
            {
              id: 1,
              planningId: 1,
              equipmentId: 1,
              type: "INSTALL" as const,
              at: "2026-02-01T10:00:00.000Z",
            },
          ],
        },
      ],
    };

    it("renders the page with equipments", () => {
      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      expect(screen.getByText("Plannings")).toBeInTheDocument();
      expect(screen.getByText(/Équipements à mettre en place/)).toBeInTheDocument();
      expect(screen.getByText(/Équipements à retirer/)).toBeInTheDocument();
    });

    it("displays equipment cards in collapsed state by default", () => {
      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      expect(screen.getByText(/Barrière × 10 \(2\.5m\)/)).toBeInTheDocument();
      // Les détails ne doivent pas être visibles par défaut (carte repliée)
      expect(screen.queryByText(/Lat:/)).not.toBeInTheDocument();
    });

    it("expands equipment card on click", () => {
      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      const card = screen.getByText(/Barrière × 10 \(2\.5m\)/).closest("div");
      fireEvent.click(card!);

      // Après le clic, les détails doivent apparaître
      expect(screen.getByText(/Lat: 48\.573400/)).toBeInTheDocument();
    });

    it("filters equipments by selected team", () => {
      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      const teamSelector = screen.getByTestId("team-selector");
      fireEvent.change(teamSelector, { target: { value: "1" } });

      // L'équipement avec action INSTALL assignée à l'équipe 1 doit être visible
      expect(screen.getByText(/Barrière × 10 \(2\.5m\)/)).toBeInTheDocument();
    });

    it("hides install column when team has no install actions", () => {
      const dataWithRemoveOnly = {
        ...mockLoaderData,
        plannings: [
          {
            id: 1,
            teamId: 1,
            actions: [
              {
                id: 1,
                planningId: 1,
                equipmentId: 1,
                type: "REMOVE" as const,
                at: "2026-02-05T16:00:00.000Z",
              },
            ],
          },
        ],
      };

      render(<SecurityCalendarPage loaderData={dataWithRemoveOnly} />);

      const teamSelector = screen.getByTestId("team-selector");
      fireEvent.change(teamSelector, { target: { value: "1" } });

      // La colonne installation ne doit pas être visible
      expect(screen.queryByText(/Équipements à mettre en place/)).not.toBeInTheDocument();
      // La colonne retrait doit être visible
      expect(screen.getByText(/Équipements à retirer/)).toBeInTheDocument();
    });

    it("shows only teams with actions in team selector", () => {
      const dataWithMultipleTeams = {
        ...mockLoaderData,
        teams: [
          { id: 1, name: "Équipe Alpha", eventId: 1 },
          { id: 2, name: "Équipe Beta", eventId: 1 },
        ],
        plannings: [
          {
            id: 1,
            teamId: 1,
            actions: [
              {
                id: 1,
                planningId: 1,
                equipmentId: 1,
                type: "INSTALL" as const,
                at: "2026-02-01T10:00:00.000Z",
              },
            ],
          },
          {
            id: 2,
            teamId: 2,
            actions: [],
          },
        ],
      };

      render(<SecurityCalendarPage loaderData={dataWithMultipleTeams} />);

      const teamSelector = screen.getByTestId("team-selector");
      
      // Seule l'équipe Alpha (avec actions) doit être dans la liste
      expect(teamSelector.textContent).toContain("Équipe Alpha");
      expect(teamSelector.textContent).not.toContain("Équipe Beta");
    });

    it("triggers hover on equipment card", () => {
      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      const card = screen.getByText(/Barrière × 10 \(2\.5m\)/).closest("div");
      
      fireEvent.mouseEnter(card!);
      
      // La carte de prévisualisation doit afficher l'équipement
      expect(screen.getByText(/Map: Barrière/)).toBeInTheDocument();
      
      fireEvent.mouseLeave(card!);
      
      // Après sortie, la carte doit revenir à l'état par défaut
      expect(screen.getByText(/No equipment/)).toBeInTheDocument();
    });

    it("calls assignEquipmentToTeam when changing team", async () => {
      const mockAssign = vi.mocked(assignEquipmentToTeam);
      mockAssign.mockResolvedValueOnce({ success: true });

      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      // Déplier la carte
      const card = screen.getByText(/Barrière × 10 \(2\.5m\)/).closest("div");
      fireEvent.click(card!);

      // Attendre que le select soit visible
      await waitFor(() => {
        const select = screen.getAllByRole("combobox").find(
          (el) => el.querySelector('option[value="2"]')
        );
        expect(select).toBeInTheDocument();
      });

      const selects = screen.getAllByRole("combobox");
      const equipmentSelect = selects.find((el) =>
        el.querySelector('option[value="2"]')
      );

      // Changer d'équipe
      fireEvent.change(equipmentSelect!, { target: { value: "2" } });

      await waitFor(() => {
        expect(mockAssign).toHaveBeenCalledWith(
          1,
          2,
          "INSTALL",
          "2026-02-01T10:00:00.000Z",
          mockLoaderData.plannings
        );
      });
    });
  });
});
