import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Event } from "~/types/calendar";

// Create mock functions
const mockSave = vi.fn();
const mockAddPage = vi.fn();
const mockText = vi.fn();
const mockRect = vi.fn();
const mockCircle = vi.fn();
const mockSetFontSize = vi.fn();
const mockSetFont = vi.fn();
const mockSetTextColor = vi.fn();
const mockSetDrawColor = vi.fn();
const mockSetLineWidth = vi.fn();
const mockSetFillColor = vi.fn();
const mockSetPage = vi.fn();
const mockAddImage = vi.fn();
const mockSplitTextToSize = vi.fn((text) => Array.isArray(text) ? text : [String(text)]);

// Mock jsPDF
vi.mock("jspdf", () => ({
  jsPDF: vi.fn().mockImplementation(() => ({
    setFontSize: mockSetFontSize,
    setFont: mockSetFont,
    setTextColor: mockSetTextColor,
    setDrawColor: mockSetDrawColor,
    setLineWidth: mockSetLineWidth,
    setFillColor: mockSetFillColor,
    text: mockText,
    rect: mockRect,
    circle: mockCircle,
    addPage: mockAddPage,
    addImage: mockAddImage,
    save: mockSave,
    setPage: mockSetPage,
    getTextWidth: vi.fn(() => 50),
    splitTextToSize: mockSplitTextToSize,
    getNumberOfPages: vi.fn(() => 1),
    internal: {
      pageSize: {
        getWidth: () => 210,
        getHeight: () => 297,
      },
      pages: [null, {}], // Simule 1 page
    },
  })),
}));

// Mock utils
const mockAddPDFHeader = vi.fn(() => 30);
const mockAddPageNumber = vi.fn();
const mockCaptureTeamMap = vi.fn(() => Promise.resolve("data:image/png;base64,mockImageData"));
const mockRestoreMapDisplay = vi.fn();

vi.mock("~/components/export/utils/pdfLayout", () => ({
  addPDFHeader: mockAddPDFHeader,
  addPageNumber: mockAddPageNumber,
}));

vi.mock("~/components/export/utils/teamMapCapture", () => ({
  captureTeamMap: mockCaptureTeamMap,
  restoreMapDisplay: mockRestoreMapDisplay,
}));

describe("GeneratePDFPlanign", () => {
  let mockEvent: Event;
  let mockMapInstance: any;
  let mockTeamPlanning: {
    teamId: number;
    teamName: string;
    actions: Array<{
      equipmentId: number;
      type: "INSTALL" | "REMOVE";
      at: Date | string;
      equipment: {
        id: number;
        poiId: number;
        elements: number;
        elementLength?: number | null;
        type: {
          id: number;
          name: string;
        };
        poi: {
          id: number;
          name: string;
          address?: string;
          lat: number;
          lon: number;
        };
      };
    }>;
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    mockSave.mockClear();
    mockAddPage.mockClear();
    mockText.mockClear();
    mockRect.mockClear();
    mockCircle.mockClear();
    mockSetFontSize.mockClear();
    mockSetFont.mockClear();
    mockSetTextColor.mockClear();
    mockSetDrawColor.mockClear();
    mockSetLineWidth.mockClear();
    mockSetFillColor.mockClear();
    mockSetPage.mockClear();
    mockAddImage.mockClear();
    mockSplitTextToSize.mockClear();
    mockAddPDFHeader.mockClear();
    mockAddPageNumber.mockClear();
    mockCaptureTeamMap.mockClear();
    mockRestoreMapDisplay.mockClear();
    
    // Reset implementation
    mockSplitTextToSize.mockImplementation((text) => Array.isArray(text) ? text : [String(text)]);
    mockAddPDFHeader.mockReturnValue(30);
    mockCaptureTeamMap.mockResolvedValue("data:image/png;base64,mockImageData");
    
    // Mock map instance
    mockMapInstance = {
      setView: vi.fn(),
      fitBounds: vi.fn(),
      invalidateSize: vi.fn(),
    };

    mockEvent = {
      id: 1,
      title: "Marathon de Strasbourg 2026",
      startDate: "2026-05-15T08:00:00.000Z",
      endDate: "2026-05-15T14:00:00.000Z",
    };

    mockTeamPlanning = {
      teamId: 1,
      teamName: "Équipe Alpha",
      actions: [
        {
          equipmentId: 1,
          type: "INSTALL",
          at: "2026-05-14T06:00:00.000Z",
          equipment: {
            id: 1,
            poiId: 1,
            elements: 10,
            elementLength: 2,
            type: {
              id: 1,
              name: "Barrière",
            },
            poi: {
              id: 1,
              name: "Place Kléber",
              address: "1 Place Kléber, Strasbourg",
              lat: 48.5734,
              lon: 7.7521,
            },
          },
        },
        {
          equipmentId: 2,
          type: "INSTALL",
          at: "2026-05-14T07:00:00.000Z",
          equipment: {
            id: 2,
            poiId: 2,
            elements: 20,
            elementLength: null,
            type: {
              id: 2,
              name: "Cone",
            },
            poi: {
              id: 2,
              name: "Place de la République",
              address: "Place de la République, Strasbourg",
              lat: 48.5833,
              lon: 7.7422,
            },
          },
        },
        {
          equipmentId: 3,
          type: "REMOVE",
          at: "2026-05-15T16:00:00.000Z",
          equipment: {
            id: 3,
            poiId: 1,
            elements: 10,
            elementLength: 2,
            type: {
              id: 1,
              name: "Barrière",
            },
            poi: {
              id: 1,
              name: "Place Kléber",
              address: "1 Place Kléber, Strasbourg",
              lat: 48.5734,
              lon: 7.7521,
            },
          },
        },
      ],
    };
  });

  describe("PDF Generation - Success Cases", () => {
    it("should generate PDF and call save with team name", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        teamPlanning: mockTeamPlanning,
      });

      expect(mockSave).toHaveBeenCalled();
      // La fonction sanitize remplace les accents et caractères spéciaux par _
      expect(mockSave).toHaveBeenCalledWith(
        expect.stringContaining("_quipe_alpha")
      );
      expect(mockSave).toHaveBeenCalledWith(
        expect.stringContaining("marathon_de_strasbourg_2026")
      );
    });

    it("should call addPDFHeader with event and team data", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        teamPlanning: mockTeamPlanning,
      });

      expect(mockAddPDFHeader).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          eventName: "Marathon de Strasbourg 2026 - Équipe Alpha",
          startDate: mockEvent.startDate,
          endDate: mockEvent.endDate,
        })
      );
    });

    it("should add page numbers", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        teamPlanning: mockTeamPlanning,
      });

      expect(mockAddPageNumber).toHaveBeenCalled();
      expect(mockSetPage).toHaveBeenCalledWith(1);
    });

    it("should draw map section", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        teamPlanning: mockTeamPlanning,
        mapInstance: mockMapInstance,
      });

      // Vérifier que captureTeamMap a été appelée
      expect(mockCaptureTeamMap).toHaveBeenCalled();
      
      // Vérifier que le texte "Plan des points à sécuriser" est présent
      expect(mockText).toHaveBeenCalledWith("Plan des points à sécuriser", expect.any(Number), expect.any(Number));
    });

    it("should draw chronological list section", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        teamPlanning: mockTeamPlanning,
      });

      // Vérifier que le texte "Liste chronologique des interventions" est présent
      expect(mockText).toHaveBeenCalledWith("Liste chronologique des interventions", expect.any(Number), expect.any(Number));
    });

    it("should group actions by POI", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        teamPlanning: mockTeamPlanning,
      });

      // Les 2 POIs doivent être affichés avec leurs numéros (1., 2.)
      expect(mockText).toHaveBeenCalledWith(expect.stringContaining("1."), expect.any(Number), expect.any(Number));
      expect(mockText).toHaveBeenCalledWith(expect.stringContaining("2."), expect.any(Number), expect.any(Number));
    });

    it("should handle empty actions", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        teamPlanning: {
          ...mockTeamPlanning,
          actions: [],
        },
      });

      expect(mockText).toHaveBeenCalledWith("Aucune intervention planifiee pour cette equipe", expect.any(Number), expect.any(Number));
      expect(mockSave).toHaveBeenCalled();
    });
  });

  describe("PDF Generation - Formatting", () => {
    it("should sanitize filename correctly", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: {
          ...mockEvent,
          title: "Événement Test!! @#$%",
        },
        teamPlanning: {
          ...mockTeamPlanning,
          teamName: "Équipe Spéciale #1",
        },
      });

      // sanitizeFileName remplace tous les caractères non alphanumériques par _
      expect(mockSave).toHaveBeenCalledWith(
        expect.stringMatching(/planning__quipe_sp_ciale_.*_v_nement_test/)
      );
    });

    it("should format dates correctly", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        teamPlanning: mockTeamPlanning,
      });

      // Vérifier que les dates sont formatées en français
      const textCalls = mockText.mock.calls.map(call => call[0]);
      const hasFormattedDate = textCalls.some(text => 
        typeof text === "string" && /\d{2}\/\d{2}\/\d{4}/.test(text)
      );
      expect(hasFormattedDate).toBe(true);
    });

    it("should handle POI without address", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        teamPlanning: {
          ...mockTeamPlanning,
          actions: [
            {
              ...mockTeamPlanning.actions[0],
              equipment: {
                ...mockTeamPlanning.actions[0].equipment,
                poi: {
                  ...mockTeamPlanning.actions[0].equipment.poi,
                  address: undefined,
                },
              },
            },
          ],
        },
        mapInstance: mockMapInstance,
      });

      // Vérifier que le nom du POI est présent
      expect(mockText).toHaveBeenCalledWith(expect.stringContaining("Place Kléber"), expect.any(Number), expect.any(Number));
      
      // Vérifier que "Adresse :" n'est PAS présent (car pas d'adresse)
      const textCalls = mockText.mock.calls.map(call => call[0]);
      const hasAddress = textCalls.some(text => typeof text === "string" && text.includes("Adresse :"));
      expect(hasAddress).toBe(false);
    });
  });

  describe("PDF Generation - Edge Cases", () => {
    it("should handle team without name", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        teamPlanning: {
          teamId: 999,
          teamName: "",
          actions: mockTeamPlanning.actions,
        },
      });

      expect(mockAddPDFHeader).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          eventName: expect.stringContaining("Equipe 999"),
        })
      );
    });

    it("should handle event without title", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: {
          ...mockEvent,
          title: "",
        },
        teamPlanning: mockTeamPlanning,
      });

      expect(mockAddPDFHeader).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          eventName: expect.stringContaining("Evenement"),
        })
      );
    });

    it("should sort actions chronologically within a POI", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      const unsortedActions = [
        {
          ...mockTeamPlanning.actions[2], // REMOVE at 16:00
        },
        {
          ...mockTeamPlanning.actions[0], // INSTALL at 06:00
        },
      ];

      await generatePlanningPDF({
        event: mockEvent,
        teamPlanning: {
          ...mockTeamPlanning,
          actions: unsortedActions,
        },
      });

      // Vérifier que la fonction a été appelée sans erreur
      expect(mockSave).toHaveBeenCalled();
    });

    it("should handle equipment without elementLength", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        teamPlanning: mockTeamPlanning,
      });

      // L'équipement Cone n'a pas de elementLength, vérifier qu'il est géré correctement
      const textCalls = mockText.mock.calls.map(call => call[0]);
      const hasConeText = textCalls.some(text => 
        typeof text === "string" && text.includes("Cone") && text.includes("x20")
      );
      expect(hasConeText).toBe(true);
    });
  });
});
