import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { ExportModal } from "~/components/export/ExportModal";
import type { POI } from "~/components/map/types";
import { mockToast } from "../../testHelpers/toastHelpers";

// Mock generatePOIPDF
const mockGeneratePOIPDF = vi.fn();
vi.mock("~/components/export/generatePOIPDF", () => ({
  generatePOIPDF: (params: any) => mockGeneratePOIPDF(params),
}));

// Mock DraggableModal
vi.mock("~/components/common/DraggableModal", () => ({
  DraggableModal: ({
    isOpen,
    onClose,
    title,
    children,
  }: {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
  }) =>
    isOpen ? (
      <div data-testid="draggable-modal">
        <h2>{title}</h2>
        <button onClick={onClose} data-testid="modal-close">
          Close
        </button>
        {children}
      </div>
    ) : null,
}));

// Mock useLoaderData and useSearchParams
const mockSetSearchParams = vi.fn();
let mockSearchParams = new URLSearchParams();
let mockLoaderData: { pois: POI[]; events: any[] } = { pois: [], events: [] };

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useSearchParams: () => [mockSearchParams, mockSetSearchParams],
    useLoaderData: () => mockLoaderData,
  };
});

describe("ExportModal", () => {
  const mockMapInstance = { on: vi.fn(), off: vi.fn() };

  const mockPois = [
    { id: 1, name: "POI 1", lat: 48.5, lon: 7.5, eventId: 1 },
    { id: 2, name: "POI 2", lat: 48.6, lon: 7.6, eventId: 1 },
    { id: 3, name: "POI 3", lat: 48.7, lon: 7.7, eventId: 2 },
  ];

  const mockEvents = [
    {
      id: 1,
      title: "Event 1",
      startDate: "2024-01-01",
      endDate: "2024-01-10",
      geometries: [
        {
          points: [{ id: 1 }, { id: 2 }],
        },
      ],
    },
    {
      id: 2,
      title: "Event 2",
      startDate: "2024-02-01",
      endDate: "2024-02-10",
      geometries: [
        {
          points: [{ id: 3 }],
        },
      ],
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
    mockLoaderData = { pois: mockPois, events: mockEvents };
    mockGeneratePOIPDF.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Rendering - Modal Closed", () => {
    it("does not render when exportModal param is not set", () => {
      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(screen.queryByTestId("draggable-modal")).not.toBeInTheDocument();
    });

    it("does not render when exportModal param is not 'pdf'", () => {
      mockSearchParams = new URLSearchParams("exportModal=excel");

      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(screen.queryByTestId("draggable-modal")).not.toBeInTheDocument();
    });
  });

  describe("Rendering - Modal Open", () => {
    beforeEach(() => {
      mockSearchParams = new URLSearchParams("exportModal=pdf");
    });

    it("renders modal when exportModal=pdf", () => {
      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(screen.getByTestId("draggable-modal")).toBeInTheDocument();
    });

    it("renders modal title", () => {
      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(screen.getByRole("heading", { name: "Générer le PDF" })).toBeInTheDocument();
    });

    it("renders event selection info when no event selected", () => {
      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(screen.getByText("Événement sélectionné:")).toBeInTheDocument();
      expect(
        screen.getByText("Aucun événement sélectionné")
      ).toBeInTheDocument();
    });

    it("renders selected event title when event is selected", () => {
      mockSearchParams = new URLSearchParams("exportModal=pdf&eventId=1");

      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(screen.getByText("Event 1")).toBeInTheDocument();
    });

    it("displays POI count when no event selected", () => {
      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(
        screen.getByText(/3 points à sécuriser seront affichés dans le PDF/)
      ).toBeInTheDocument();
    });

    it("displays filtered POI count when event is selected", () => {
      mockSearchParams = new URLSearchParams("exportModal=pdf&eventId=1");

      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(
        screen.getByText(/2 points à sécuriser seront affichés dans le PDF/)
      ).toBeInTheDocument();
    });

    it("displays singular form for 1 POI", () => {
      mockSearchParams = new URLSearchParams("exportModal=pdf&eventId=2");

      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(
        screen.getByText(/1 point à sécuriser sera affiché dans le PDF/)
      ).toBeInTheDocument();
    });

    it("renders cancel button", () => {
      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(screen.getByText("Annuler")).toBeInTheDocument();
    });

    it("renders generate button with default text", () => {
      render(<ExportModal mapInstance={mockMapInstance} />);

      const buttons = screen.getAllByRole("button");
      const generateButton = buttons.find(btn => btn.textContent === "Générer le PDF");
      expect(generateButton).toBeInTheDocument();
    });
  });

  describe("Event Filtering", () => {
    beforeEach(() => {
      mockSearchParams = new URLSearchParams("exportModal=pdf");
    });

    it("shows all POIs when no event selected", () => {
      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(screen.getByText(/3 points/)).toBeInTheDocument();
    });

    it("filters POIs by selected event", () => {
      mockSearchParams = new URLSearchParams("exportModal=pdf&eventId=1");

      render(<ExportModal mapInstance={mockMapInstance} />);

      // Event 1 has POIs 1 and 2
      expect(screen.getByText(/2 points/)).toBeInTheDocument();
    });

    it("handles event with single POI", () => {
      mockSearchParams = new URLSearchParams("exportModal=pdf&eventId=2");

      render(<ExportModal mapInstance={mockMapInstance} />);

      // Event 2 has only POI 3
      expect(screen.getByText(/1 point/)).toBeInTheDocument();
    });

    it("handles non-existent event ID", () => {
      mockSearchParams = new URLSearchParams("exportModal=pdf&eventId=999");

      render(<ExportModal mapInstance={mockMapInstance} />);

      // No event found, should show 0 POIs
      expect(screen.getByText(/0 point/)).toBeInTheDocument();
    });
  });

  describe("Close Functionality", () => {
    beforeEach(() => {
      mockSearchParams = new URLSearchParams("exportModal=pdf");
    });

    it("closes modal when cancel button is clicked", () => {
      render(<ExportModal mapInstance={mockMapInstance} />);

      const cancelButton = screen.getByText("Annuler");
      fireEvent.click(cancelButton);

      expect(mockSetSearchParams).toHaveBeenCalled();
      const newParams = mockSetSearchParams.mock.calls[0][0];
      expect(newParams.has("exportModal")).toBe(false);
    });

    it("removes pdfGenerating param when closing", async () => {
      mockSearchParams = new URLSearchParams(
        "exportModal=pdf&pdfGenerating=true"
      );

      render(<ExportModal mapInstance={mockMapInstance} />);

      await waitFor(() => {
        expect(mockSetSearchParams).toHaveBeenCalled();
      });

      // After PDF generation completes, params should be cleared
      const lastCall = mockSetSearchParams.mock.calls[mockSetSearchParams.mock.calls.length - 1][0];
      expect(lastCall.has("pdfGenerating")).toBe(false);
    });

    it("does not close modal when generating", async () => {
      mockSearchParams = new URLSearchParams(
        "exportModal=pdf&pdfGenerating=true"
      );
      mockGeneratePOIPDF.mockImplementation(
        () => new Promise(() => {}) // Never resolves
      );

      render(<ExportModal mapInstance={mockMapInstance} />);

      await waitFor(() => {
        expect(screen.getByText("Génération en cours...")).toBeInTheDocument();
      });

      const cancelButton = screen.getByText("Annuler");
      expect(cancelButton).toBeDisabled();
    });
  });

  describe("PDF Generation - Success", () => {
    beforeEach(() => {
      mockSearchParams = new URLSearchParams(
        "exportModal=pdf&pdfGenerating=true"
      );
    });

    it("calls generatePOIPDF when pdfGenerating is true", async () => {
      render(<ExportModal mapInstance={mockMapInstance} />);

      await waitFor(() => {
        expect(mockGeneratePOIPDF).toHaveBeenCalledTimes(1);
      });
    });

    it("passes all POIs when no event selected", async () => {
      mockSearchParams = new URLSearchParams(
        "exportModal=pdf&pdfGenerating=true"
      );

      render(<ExportModal mapInstance={mockMapInstance} />);

      await waitFor(() => {
        expect(mockGeneratePOIPDF).toHaveBeenCalledWith(
          expect.objectContaining({
            pois: mockPois,
            selectedEvent: "Tous les événements",
            mapInstance: mockMapInstance,
          })
        );
      });
    });

    it("passes filtered POIs when event is selected", async () => {
      mockSearchParams = new URLSearchParams(
        "exportModal=pdf&eventId=1&pdfGenerating=true"
      );

      render(<ExportModal mapInstance={mockMapInstance} />);

      await waitFor(() => {
        expect(mockGeneratePOIPDF).toHaveBeenCalledWith(
          expect.objectContaining({
            pois: [mockPois[0], mockPois[1]], // POIs 1 and 2
            selectedEvent: "Event 1",
            startDate: "2024-01-01",
            endDate: "2024-01-10",
          })
        );
      });
    });

    it("closes modal after successful generation", async () => {
      render(<ExportModal mapInstance={mockMapInstance} />);

      await waitFor(() => {
        expect(mockSetSearchParams).toHaveBeenCalled();
      });

      const newParams =
        mockSetSearchParams.mock.calls[
          mockSetSearchParams.mock.calls.length - 1
        ][0];
      expect(newParams.has("exportModal")).toBe(false);
      expect(newParams.has("pdfGenerating")).toBe(false);
    });

    it("shows generating text while generating", async () => {
      mockGeneratePOIPDF.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100))
      );

      render(<ExportModal mapInstance={mockMapInstance} />);

      await waitFor(() => {
        expect(
          screen.getByText("Génération en cours...")
        ).toBeInTheDocument();
      });
    });

    it("disables buttons while generating", async () => {
      mockGeneratePOIPDF.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100))
      );

      render(<ExportModal mapInstance={mockMapInstance} />);

      await waitFor(() => {
        const generateButton = screen.getByText("Génération en cours...");
        const cancelButton = screen.getByText("Annuler");
        expect(generateButton).toBeDisabled();
        expect(cancelButton).toBeDisabled();
      });
    });
  });

  describe("PDF Generation - Error Handling", () => {
    beforeEach(() => {
      mockSearchParams = new URLSearchParams(
        "exportModal=pdf&pdfGenerating=true"
      );
    });

    it("shows alert on generation error", async () => {
      const { toastSpy, cleanup } = mockToast();
      mockGeneratePOIPDF.mockRejectedValueOnce(new Error("PDF error"));

      render(<ExportModal mapInstance={mockMapInstance} />);

      await waitFor(() => {
        expect(toastSpy).toHaveBeenCalledWith(
          "Erreur lors de la génération du PDF. Veuillez réessayer.",
          "error"
        );
      });
      
      cleanup();
    });

    it("removes pdfGenerating flag after error", async () => {
      mockGeneratePOIPDF.mockRejectedValueOnce(new Error("PDF error"));

      render(<ExportModal mapInstance={mockMapInstance} />);

      await waitFor(() => {
        expect(mockSetSearchParams).toHaveBeenCalled();
      });

      const newParams =
        mockSetSearchParams.mock.calls[
          mockSetSearchParams.mock.calls.length - 1
        ][0];
      expect(newParams.has("pdfGenerating")).toBe(false);
    });

    it("keeps modal open after error", async () => {
      const { toastSpy, cleanup } = mockToast();
      mockSearchParams = new URLSearchParams(
        "exportModal=pdf&pdfGenerating=true"
      );
      mockGeneratePOIPDF.mockRejectedValueOnce(new Error("PDF error"));

      render(<ExportModal mapInstance={mockMapInstance} />);

      await waitFor(() => {
        expect(toastSpy).toHaveBeenCalled();
      });

      // Modal should still be open (we can still see its content)
      expect(screen.getByText("Événement sélectionné:")).toBeInTheDocument();
      expect(screen.getByTestId("draggable-modal")).toBeInTheDocument();
      
      cleanup();
    });
  });

  describe("Generate Button Behavior", () => {
    beforeEach(() => {
      mockSearchParams = new URLSearchParams("exportModal=pdf");
    });

    it("sets pdfGenerating flag when generate button clicked", () => {
      render(<ExportModal mapInstance={mockMapInstance} />);

      const buttons = screen.getAllByRole("button");
      const generateButton = buttons.find(btn => btn.textContent === "Générer le PDF");
      fireEvent.click(generateButton!);

      expect(mockSetSearchParams).toHaveBeenCalled();
      const newParams = mockSetSearchParams.mock.calls[0][0];
      expect(newParams.get("pdfGenerating")).toBe("true");
    });

    it("shows loading text when mapInstance is not provided", () => {
      render(<ExportModal mapInstance={undefined} />);

      expect(screen.getByText("Chargement...")).toBeInTheDocument();
    });

    it("disables generate button when mapInstance is not provided", () => {
      render(<ExportModal mapInstance={undefined} />);

      const button = screen.getByText("Chargement...");
      expect(button).toBeDisabled();
    });

    it("shows disabled state when mapInstance is missing", () => {
      render(<ExportModal mapInstance={undefined} />);

      const buttons = screen.getAllByRole("button");
      const generateButton = buttons.find(btn => btn.textContent === "Chargement...");
      
      expect(generateButton).toBeDisabled();
      expect(generateButton).toBeInTheDocument();
    });

    it("prevents multiple clicks while generating", async () => {
      mockSearchParams = new URLSearchParams(
        "exportModal=pdf&pdfGenerating=true"
      );
      mockGeneratePOIPDF.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100))
      );

      render(<ExportModal mapInstance={mockMapInstance} />);

      await waitFor(() => {
        const button = screen.getByText("Génération en cours...");
        expect(button).toBeDisabled();
      });

      // Should only be called once, not multiple times
      expect(mockGeneratePOIPDF).toHaveBeenCalledTimes(1);
    });
  });

  describe("Generate Button - No Multiple Triggers", () => {
    it("does not generate twice on re-render", async () => {
      mockSearchParams = new URLSearchParams(
        "exportModal=pdf&pdfGenerating=true"
      );

      const { rerender } = render(
        <ExportModal mapInstance={mockMapInstance} />
      );

      await waitFor(() => {
        expect(mockGeneratePOIPDF).toHaveBeenCalledTimes(1);
      });

      // Re-render should not trigger another generation
      rerender(<ExportModal mapInstance={mockMapInstance} />);

      expect(mockGeneratePOIPDF).toHaveBeenCalledTimes(1);
    });
  });

  describe("Event Data Handling", () => {
    beforeEach(() => {
      mockSearchParams = new URLSearchParams("exportModal=pdf");
    });

    it("handles events without geometries", () => {
      mockLoaderData = {
        pois: mockPois,
        events: [{ id: 999, title: "Event Without Geometries" }], // Use event ID that has no matching POIs
      };
      mockSearchParams = new URLSearchParams("exportModal=pdf&eventId=999");

      render(<ExportModal mapInstance={mockMapInstance} />);

      // Should show 0 POIs since event ID 999 has no matching POIs
      expect(screen.getByText(/0 point/)).toBeInTheDocument();
    });

    it("handles empty events array", () => {
      mockLoaderData = { pois: mockPois, events: [] };

      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(
        screen.getByText("Aucun événement sélectionné")
      ).toBeInTheDocument();
    });

    it("handles empty POIs array", () => {
      mockLoaderData = { pois: [], events: mockEvents };

      render(<ExportModal mapInstance={mockMapInstance} />);

      expect(screen.getByText(/0 point/)).toBeInTheDocument();
    });
  });
});
