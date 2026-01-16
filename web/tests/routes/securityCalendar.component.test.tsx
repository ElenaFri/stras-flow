import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SecurityCalendarPage from "~/routes/securityCalendar";
import { mockToast } from "../testHelpers/toastHelpers";

const mockNavigate = vi.fn();
const mockRevalidate = vi.fn();

// Mock dependencies
vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: vi.fn(() => mockNavigate),
    useRevalidator: vi.fn(() => ({ revalidate: mockRevalidate })),
    redirect: vi.fn(),
  };
});

vi.mock("~/components/export/GeneratePDFPlanign", () => ({
  generatePlanningPDF: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("~/components/map/SideMenu", () => ({
  SideMenu: ({ onExpandedChange }: any) => (
    <div data-testid="side-menu">
      <button onClick={() => onExpandedChange(true)}>Expand</button>
      <button onClick={() => onExpandedChange(false)}>Collapse</button>
    </div>
  ),
}));

vi.mock("~/components/shared/EventHeader", () => ({
  EventHeader: () => <div data-testid="event-header" />,
}));

vi.mock("~/components/calendar/MapPreview", () => ({
  MapPreview: () => <div data-testid="map-preview" />,
}));

vi.mock("~/components/export/HiddenMapForPDF", () => ({
  HiddenMapForPDF: () => <div data-testid="hidden-map" />,
}));

vi.mock("~/components/intervention/TeamSelector", () => ({
  TeamSelector: ({ onSelectTeam }: any) => (
    <div data-testid="team-selector">
      <button onClick={() => onSelectTeam({ id: 1, name: "Team A" })}>Select Team</button>
    </div>
  ),
}));

describe("SecurityCalendarPage Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
    vi.stubGlobal("sessionStorage", {
      getItem: vi.fn().mockReturnValue(null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });
  });

  const mockLoaderData = {
    events: [
      { id: 1, title: "Event 1", startDate: "2024-01-01", endDate: "2024-12-31" },
    ],
    equipments: [
      { 
        id: 1, 
        typeId: 1,
        eventId: 1,
        elements: 10,
        elementLength: null,
        lat: 48.5734,
        lon: 7.7521,
        geometry: null,
        installAt: "2024-01-01T08:00:00Z",
        removeAt: null,
        comment: null,
        type: { id: 1, name: "Barrière", description: null }
      },
      { 
        id: 2, 
        typeId: 2,
        eventId: 1,
        elements: 5,
        elementLength: 2.0,
        lat: 48.5800,
        lon: 7.7600,
        geometry: null,
        installAt: null,
        removeAt: "2024-12-31T18:00:00Z",
        comment: null,
        type: { id: 2, name: "Rubalise", description: null }
      },
    ],
    teams: [
      { id: 1, name: "Team A", eventId: 1 },
      { id: 2, name: "Team B", eventId: 1 },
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
            type: "INSTALL",
            at: "2024-01-01T08:00:00Z",
          },
        ],
      },
    ],
  };

  it("should render all components", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    expect(screen.getByTestId("side-menu")).toBeInTheDocument();
    expect(screen.getByTestId("event-header")).toBeInTheDocument();
    expect(screen.getByTestId("team-selector")).toBeInTheDocument();
    expect(screen.getByTestId("map-preview")).toBeInTheDocument();
  });

  it("should render title", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    expect(screen.getByText("Plannings")).toBeInTheDocument();
    expect(screen.getByText(/À mettre en place/i)).toBeInTheDocument();
    expect(screen.getByText(/À retirer/i)).toBeInTheDocument();
  });

  it("should handle menu expansion", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    fireEvent.click(screen.getByText("Expand"));
    
    // Le padding devrait changer
    const mainDiv = screen.getByText("Plannings").parentElement?.parentElement;
    expect(mainDiv).toHaveStyle({ paddingLeft: "260px" });
  });

  it("should handle menu collapse", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    fireEvent.click(screen.getByText("Collapse"));
    
    const mainDiv = screen.getByText("Plannings").parentElement?.parentElement;
    expect(mainDiv).toHaveStyle({ paddingLeft: "20px" });
  });

  it("should render equipment cards", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    // Should show equipment types - utiliser getAllByText pour les éléments multiples
    const barriereElements = screen.getAllByText(/Barrière × 10/i);
    expect(barriereElements.length).toBeGreaterThan(0);
    const rubaliseElements = screen.getAllByText(/Rubalise × 5 \(2m\)/i);
    expect(rubaliseElements.length).toBeGreaterThan(0);
  });

  it.skip("should select event from dropdown", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);
    
    const eventSelector = screen.getAllByRole("combobox")[0];
    expect(eventSelector).toBeInTheDocument();
    
    fireEvent.change(eventSelector, { target: { value: "1" } });
    expect(eventSelector).toHaveValue("1");
  });

  describe.skip("PDF Export Functionality", () => {
    it("should not show PDF button when no team is selected", () => {
      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      expect(screen.queryByText("Imprimer")).not.toBeInTheDocument();
    });

    it("should show PDF button when a team is selected", async () => {
      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      // Sélectionner une équipe dans le select
      const teamSelector = screen.getByRole("combobox");
      fireEvent.change(teamSelector, { target: { value: "1" } });

      await vi.waitFor(() => {
        expect(screen.getByText("Imprimer")).toBeInTheDocument();
      });
    });

    it("should call generatePlanningPDF with team data when button is clicked", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");
      
      // Sélectionner un événement via sessionStorage
      (sessionStorage.getItem as any).mockReturnValue("1");

      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      // Sélectionner une équipe
      const teamSelector = screen.getByRole("combobox");
      fireEvent.change(teamSelector, { target: { value: "1" } });

      await vi.waitFor(() => {
        expect(screen.getByText("Imprimer")).toBeInTheDocument();
      });

      const exportButton = screen.getByText("Imprimer");
      fireEvent.click(exportButton);

      await vi.waitFor(() => {
        expect(generatePlanningPDF).toHaveBeenCalledWith(
          expect.objectContaining({
            event: expect.objectContaining({ id: 1, title: "Event 1" }),
            teamPlanning: expect.objectContaining({
              teamId: 1,
              teamName: "Team A",
              actions: expect.any(Array),
            }),
            mapInstance: expect.any(Object),
          })
        );
      });
    });

    it("should show alert when no event is selected", async () => {
      const { toastSpy, cleanup } = mockToast();
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");
      
      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      // Sélectionner une équipe
      const teamSelector = screen.getByRole("combobox");
      fireEvent.change(teamSelector, { target: { value: "1" } });

      await vi.waitFor(() => {
        expect(screen.getByText("Imprimer")).toBeInTheDocument();
      });

      const exportButton = screen.getByText("Imprimer");
      fireEvent.click(exportButton);

      await vi.waitFor(() => {
        expect(toastSpy).toHaveBeenCalledWith("Sélectionnez un événement avant d'exporter.", "warning");
      });

      expect(generatePlanningPDF).not.toHaveBeenCalled();
      
      cleanup();
    });

    it("should show alert when team has no planning", async () => {
      const { toastSpy, cleanup } = mockToast();
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");
      
      // Loader data with a team that has no plannings
      const loaderDataEmptyTeam = {
        ...mockLoaderData,
        plannings: [],
      };

      (sessionStorage.getItem as any).mockReturnValue("1");

      render(<SecurityCalendarPage loaderData={loaderDataEmptyTeam} />);

      // Sélectionner une équipe
      const teamSelector = screen.getByRole("combobox");
      fireEvent.change(teamSelector, { target: { value: "1" } });

      await vi.waitFor(() => {
        expect(screen.getByText("Imprimer")).toBeInTheDocument();
      });

      const exportButton = screen.getByText("Imprimer");
      fireEvent.click(exportButton);

      await vi.waitFor(() => {
        expect(toastSpy).toHaveBeenCalledWith("Aucune intervention planifiée pour Team A", "warning");
      });

      expect(generatePlanningPDF).not.toHaveBeenCalled();
      
      cleanup();
    });

    it("should handle PDF generation error", async () => {
      const { toastSpy, cleanup } = mockToast();
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");
      const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      (generatePlanningPDF as any).mockRejectedValueOnce(new Error("PDF generation failed"));

      (sessionStorage.getItem as any).mockReturnValue("1");

      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      // Sélectionner une équipe
      const teamSelector = screen.getByRole("combobox");
      fireEvent.change(teamSelector, { target: { value: "1" } });

      await vi.waitFor(() => {
        expect(screen.getByText("Imprimer")).toBeInTheDocument();
      });

      const exportButton = screen.getByText("Imprimer");
      fireEvent.click(exportButton);

      await vi.waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          "Erreur lors de la génération du PDF",
          expect.any(Error)
        );
        expect(toastSpy).toHaveBeenCalledWith("Impossible de générer le PDF", "error");
      });

      consoleErrorSpy.mockRestore();
      cleanup();
    });
  });
});
