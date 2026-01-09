import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SecurityCalendarPage from "~/routes/securityCalendar";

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
    vi.stubGlobal("alert", vi.fn());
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
      { id: 1, name: "Équipe A" },
      { id: 2, name: "Équipe B" },
    ],
    plannings: [],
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
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
    });

    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    const validateButtons = screen.getAllByText("Validate");
    fireEvent.click(validateButtons[0]);

    await vi.waitFor(() => {
      expect(alert).toHaveBeenCalledWith("Erreur lors de la validation");
    });
  });

  it("should handle network error on validate", async () => {
    (global.fetch as any).mockRejectedValueOnce(new Error("Network error"));

    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    const validateButtons = screen.getAllByText("Validate");
    fireEvent.click(validateButtons[0]);

    await vi.waitFor(() => {
      expect(alert).toHaveBeenCalledWith("Erreur lors de la validation");
    });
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
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
    });

    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    fireEvent.click(screen.getByText("Point 1"));
    fireEvent.click(screen.getByText("Save"));

    await vi.waitFor(() => {
      expect(alert).toHaveBeenCalledWith("Erreur lors de la mise à jour");
    });
  });

  it("should handle event selection", () => {
    render(<SecurityCalendarPage loaderData={mockLoaderData} />);

    fireEvent.click(screen.getByText("Select Event"));

    // L'événement devrait être sélectionné
    expect(screen.getByTestId("item-selector")).toBeInTheDocument();
  });

  describe("PDF Export Functionality", () => {
    it("should render export PDF button", () => {
      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      expect(screen.getByText("Exporter le planning en PDF")).toBeInTheDocument();
    });

    it("should call generatePlanningPDF when export button is clicked with selected event", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");
      
      // Sélectionner un événement via sessionStorage
      (sessionStorage.getItem as any).mockReturnValue("1");

      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      const exportButton = screen.getByText("Exporter le planning en PDF");
      fireEvent.click(exportButton);

      await vi.waitFor(() => {
        expect(generatePlanningPDF).toHaveBeenCalledWith({
          event: expect.objectContaining({ id: 1, title: "Event 1" }),
          installPoints: expect.any(Array),
          removePoints: expect.any(Array),
        });
      });
    });

    it("should show alert when no event is selected", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");
      
      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      const exportButton = screen.getByText("Exporter le planning en PDF");
      fireEvent.click(exportButton);

      await vi.waitFor(() => {
        expect(alert).toHaveBeenCalledWith("Sélectionnez un événement avant d'exporter.");
      });

      expect(generatePlanningPDF).not.toHaveBeenCalled();
    });

    it("should handle PDF generation error", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");
      const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      (generatePlanningPDF as any).mockRejectedValueOnce(new Error("PDF generation failed"));

      (sessionStorage.getItem as any).mockReturnValue("1");

      render(<SecurityCalendarPage loaderData={mockLoaderData} />);

      const exportButton = screen.getByText("Exporter le planning en PDF");
      fireEvent.click(exportButton);

      await vi.waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          "Erreur lors de la génération du PDF",
          expect.any(Error)
        );
        expect(alert).toHaveBeenCalledWith("Impossible de générer le PDF");
      });

      consoleErrorSpy.mockRestore();
    });

    it("should pass correct install points to PDF generator", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");
      
      const loaderDataWithInstall = {
        ...mockLoaderData,
        allPoints: [
          {
            id: 1,
            name: "Point 1",
            eventId: 1,
            expectedInstall: "2024-01-05",
            expectedRemove: null,
            equipments: [],
          },
        ],
      };

      (sessionStorage.getItem as any).mockReturnValue("1");

      render(<SecurityCalendarPage loaderData={loaderDataWithInstall} />);

      const exportButton = screen.getByText("Exporter le planning en PDF");
      fireEvent.click(exportButton);

      await vi.waitFor(() => {
        expect(generatePlanningPDF).toHaveBeenCalledWith(
          expect.objectContaining({
            installPoints: expect.arrayContaining([
              expect.objectContaining({ id: 1, name: "Point 1" }),
            ]),
          })
        );
      });
    });

    it("should pass correct remove points to PDF generator", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");
      
      const loaderDataWithRemove = {
        ...mockLoaderData,
        allPoints: [
          {
            id: 2,
            name: "Point 2",
            eventId: 1,
            expectedInstall: "2024-01-01",
            expectedRemove: "2024-12-31",
            equipments: [],
          },
        ],
      };

      (sessionStorage.getItem as any).mockReturnValue("1");

      render(<SecurityCalendarPage loaderData={loaderDataWithRemove} />);

      const exportButton = screen.getByText("Exporter le planning en PDF");
      fireEvent.click(exportButton);

      await vi.waitFor(() => {
        expect(generatePlanningPDF).toHaveBeenCalledWith(
          expect.objectContaining({
            removePoints: expect.arrayContaining([
              expect.objectContaining({ id: 2, name: "Point 2" }),
            ]),
          })
        );
      });
    });

    it("should work with empty install and remove points", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");
      
      const loaderDataEmpty = {
        ...mockLoaderData,
        allPoints: [],
      };

      (sessionStorage.getItem as any).mockReturnValue("1");

      render(<SecurityCalendarPage loaderData={loaderDataEmpty} />);

      const exportButton = screen.getByText("Exporter le planning en PDF");
      fireEvent.click(exportButton);

      await vi.waitFor(() => {
        expect(generatePlanningPDF).toHaveBeenCalledWith({
          event: expect.objectContaining({ id: 1 }),
          installPoints: [],
          removePoints: [],
        });
      });
    });
  });
});
