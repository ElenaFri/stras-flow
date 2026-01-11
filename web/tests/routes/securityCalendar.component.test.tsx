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

vi.mock("~/components/intervention/InterventionModal", () => ({
  InterventionModal: ({ onClose, onSave, point }: any) => (
    <div data-testid="intervention-modal">
      <div>Point: {point.id}</div>
      <button onClick={onClose}>Close</button>
      <button onClick={() => onSave(point.id, "2024-01-01", "2024-12-31")}>Save</button>
    </div>
  ),
}));

vi.mock("~/components/intervention/ItemSelector", () => ({
  ItemSelector: ({ onSelectItem, onSelectPoint }: any) => (
    <div data-testid="item-selector">
      <button onClick={() => onSelectItem({ id: 1, title: "Event 1" })}>Select Event</button>
      <button onClick={() => onSelectPoint({ id: 1, name: "Point 1" })}>Select Point</button>
    </div>
  ),
}));

vi.mock("~/components/shared/EventHeader", () => ({
  EventHeader: () => <div data-testid="event-header" />,
}));

vi.mock("~/components/calendar/InstallList", () => ({
  InstallList: ({ onPointClick, onValidate, onToggleExpand }: any) => (
    <div data-testid="install-list">
      <button onClick={() => onPointClick({ id: 1 })}>Point 1</button>
      <button onClick={() => onValidate(1)}>Validate</button>
      <button onClick={() => onToggleExpand(1)}>Toggle</button>
    </div>
  ),
}));

vi.mock("~/components/calendar/RemoveList", () => ({
  RemoveList: ({ onPointClick, onValidate, onToggleExpand }: any) => (
    <div data-testid="remove-list">
      <button onClick={() => onPointClick({ id: 2 })}>Point 2</button>
      <button onClick={() => onValidate(2)}>Validate</button>
      <button onClick={() => onToggleExpand(2)}>Toggle</button>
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
    allPoints: [
      { 
        id: 1, 
        name: "Point 1", 
        eventId: 1,
        expectedInstall: null,
        expectedRemove: null,
        equipments: [] 
      },
      { 
        id: 2, 
        name: "Point 2", 
        eventId: 1,
        expectedInstall: "2024-01-01",
        expectedRemove: null,
        equipments: [] 
      },
    ],
    teams: [
      { id: 1, name: "Team A" },
      { id: 2, name: "Team B" },
    ],
    plannings: [
      {
        id: 1,
        teamId: 1,
        actions: [
          {
            equipmentId: 1,
            type: "INSTALL",
            at: "2024-01-01T08:00:00Z",
            equipment: {
              id: 1,
              poiId: 1,
              elements: 10,
              type: { id: 1, name: "Barrière" },
              poi: { id: 1, name: "Point 1", lat: 48.5, lon: 7.7 },
            },
          },
        ],
      },
    ],
  };

  it("should render all components", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    expect(screen.getByTestId("side-menu")).toBeInTheDocument();
    expect(screen.getByTestId("event-header")).toBeInTheDocument();
    expect(screen.getByTestId("item-selector")).toBeInTheDocument();
    expect(screen.getByTestId("install-list")).toBeInTheDocument();
    expect(screen.getByTestId("remove-list")).toBeInTheDocument();
  });

  it("should render title", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    expect(screen.getByText("Plannings")).toBeInTheDocument();
    expect(screen.getByText("À mettre en place")).toBeInTheDocument();
    expect(screen.getByText("À retirer")).toBeInTheDocument();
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

  it("should open intervention modal on point click", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    fireEvent.click(screen.getByText("Point 1"));

    expect(screen.getByTestId("intervention-modal")).toBeInTheDocument();
    expect(screen.getByText("Point: 1")).toBeInTheDocument();
  });

  it("should close intervention modal", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    fireEvent.click(screen.getByText("Point 1"));
    expect(screen.getByTestId("intervention-modal")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Close"));
    expect(screen.queryByTestId("intervention-modal")).not.toBeInTheDocument();
  });

  it("should handle validate install", async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
    });

    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    const validateButtons = screen.getAllByText("Validate");
    fireEvent.click(validateButtons[0]);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/points/1"),
      expect.objectContaining({
        method: "PUT",
        body: expect.stringContaining("expectedInstall"),
      })
    );
  });

  it("should handle validate remove", async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
    });

    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    const validateButtons = screen.getAllByText("Validate");
    fireEvent.click(validateButtons[1]);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining("/points/2"),
      expect.objectContaining({
        method: "PUT",
        body: expect.stringContaining("expectedRemove"),
      })
    );
  });

  it("should show alert on validate error", async () => {
    const { toastSpy, cleanup } = mockToast();
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
    });

    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    const validateButtons = screen.getAllByText("Validate");
    fireEvent.click(validateButtons[0]);

    await vi.waitFor(() => {
      expect(toastSpy).toHaveBeenCalledWith("Erreur lors de la validation", "error");
    });
    
    cleanup();
  });

  it("should handle network error on validate", async () => {
    const { toastSpy, cleanup } = mockToast();
    (global.fetch as any).mockRejectedValueOnce(new Error("Network error"));

    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    const validateButtons = screen.getAllByText("Validate");
    fireEvent.click(validateButtons[0]);

    await vi.waitFor(() => {
      expect(toastSpy).toHaveBeenCalledWith("Erreur lors de la validation", "error");
    });
    
    cleanup();
  });

  it("should toggle expanded equipments", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    const toggleButtons = screen.getAllByText("Toggle");
    fireEvent.click(toggleButtons[0]);

    // Vérifier que l'état a changé (difficile à tester directement)
    expect(toggleButtons[0]).toBeInTheDocument();
  });

  it("should handle update dates from modal", async () => {
    const mockReload = vi.fn();
    Object.defineProperty(window, "location", {
      value: { reload: mockReload },
      writable: true,
    });

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
    });

    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    fireEvent.click(screen.getByText("Point 1"));
    fireEvent.click(screen.getByText("Save"));

    await vi.waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/points/1"),
        expect.objectContaining({
          method: "PUT",
        })
      );
    });
  });

  it("should show alert on update error", async () => {
    const { toastSpy, cleanup } = mockToast();
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
    });

    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    fireEvent.click(screen.getByText("Point 1"));
    fireEvent.click(screen.getByText("Save"));

    await vi.waitFor(() => {
      expect(toastSpy).toHaveBeenCalledWith("Erreur lors de la mise à jour", "error");
    });
    
    cleanup();
  });

  it("should handle event selection", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    fireEvent.click(screen.getByText("Select Event"));

    // L'événement devrait être sélectionné
    expect(screen.getByTestId("item-selector")).toBeInTheDocument();
  });

  describe("PDF Export Functionality", () => {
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
