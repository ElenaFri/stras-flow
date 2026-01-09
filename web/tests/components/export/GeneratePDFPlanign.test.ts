import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Event, PointOfInterest } from "~/types/calendar";

// Create mock functions
const mockSave = vi.fn();
const mockAddPage = vi.fn();
const mockText = vi.fn();
const mockRect = vi.fn();
const mockSetFontSize = vi.fn();
const mockSetFont = vi.fn();
const mockSetTextColor = vi.fn();
const mockSetDrawColor = vi.fn();
const mockSetLineWidth = vi.fn();
const mockSetFillColor = vi.fn();
const mockSetPage = vi.fn();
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
    addPage: mockAddPage,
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

vi.mock("~/components/export/utils/pdfLayout", () => ({
  addPDFHeader: mockAddPDFHeader,
  addPageNumber: mockAddPageNumber,
}));

describe("GeneratePDFPlanign", () => {
  let mockEvent: Event;
  let mockInstallPoints: PointOfInterest[];
  let mockRemovePoints: PointOfInterest[];

  beforeEach(async () => {
    vi.clearAllMocks();
    mockSave.mockClear();
    mockAddPage.mockClear();
    mockText.mockClear();
    mockRect.mockClear();
    mockSetFontSize.mockClear();
    mockSetFont.mockClear();
    mockSetTextColor.mockClear();
    mockSetDrawColor.mockClear();
    mockSetLineWidth.mockClear();
    mockSetFillColor.mockClear();
    mockSetPage.mockClear();
    mockSplitTextToSize.mockClear();
    mockAddPDFHeader.mockClear();
    mockAddPageNumber.mockClear();
    
    // Reset implementation
    mockSplitTextToSize.mockImplementation((text) => Array.isArray(text) ? text : [String(text)]);
    mockAddPDFHeader.mockReturnValue(30);

    mockEvent = {
      id: 1,
      title: "Marathon de Strasbourg 2026",
      startDate: "2026-05-15T08:00:00.000Z",
      endDate: "2026-05-15T14:00:00.000Z",
    };

    mockInstallPoints = [
      {
        id: 1,
        name: "Point A",
        lat: 48.5734,
        lng: 7.7521,
        eventId: 1,
        address: "1 Place Kléber, Strasbourg",
        expectedInstall: "2026-05-14T06:00:00.000Z",
        equipments: [
          {
            id: 1,
            type: { id: 1, name: "Barrière" },
            elements: 10,
            elementLength: 2,
            poiId: 1,
          },
        ],
      },
      {
        id: 2,
        name: "Point B",
        lat: 48.5833,
        lng: 7.7422,
        eventId: 1,
        address: "Place de la République",
        expectedInstall: "2026-05-14T07:00:00.000Z",
        equipments: [
          {
            id: 2,
            type: { id: 2, name: "Cone" },
            elements: 20,
            poiId: 2,
          },
        ],
      },
    ];

    mockRemovePoints = [
      {
        id: 3,
        name: "Point C",
        lat: 48.5800,
        lng: 7.7500,
        eventId: 1,
        address: "Parc de l'Orangerie",
        expectedRemove: "2026-05-15T16:00:00.000Z",
        equipments: [
          {
            id: 3,
            type: { id: 1, name: "Barrière" },
            elements: 15,
            elementLength: 2,
            poiId: 3,
          },
        ],
      },
    ];
  });

  describe("PDF Generation - Success Cases", () => {
    it("should generate PDF and call save", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: mockInstallPoints,
        removePoints: mockRemovePoints,
      });

      expect(mockSave).toHaveBeenCalled();
      expect(mockSave).toHaveBeenCalledWith(
        expect.stringContaining("planning_")
      );
    });

    it("should call addPDFHeader with event data", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: mockInstallPoints,
        removePoints: mockRemovePoints,
      });

      expect(mockAddPDFHeader).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          eventName: "Marathon de Strasbourg 2026",
          startDate: mockEvent.startDate,
          endDate: mockEvent.endDate,
        })
      );
    });

    it("should add page numbers", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: mockInstallPoints,
        removePoints: mockRemovePoints,
      });

      expect(mockAddPageNumber).toHaveBeenCalled();
    });

    it("should render table headers", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: mockInstallPoints,
        removePoints: [],
      });

      // Should draw header rectangles
      expect(mockRect).toHaveBeenCalled();
      // Should have set fonts
      expect(mockSetFont).toHaveBeenCalledWith("helvetica", "bold");
    });

    it("should render install points section", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: mockInstallPoints,
        removePoints: [],
      });

      // Should call text for section title and points
      expect(mockText).toHaveBeenCalled();
    });

    it("should render remove points section", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: [],
        removePoints: mockRemovePoints,
      });

      expect(mockText).toHaveBeenCalled();
    });

    it("should handle empty install points", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: [],
        removePoints: mockRemovePoints,
      });

      expect(mockSave).toHaveBeenCalled();
    });

    it("should handle empty remove points", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: mockInstallPoints,
        removePoints: [],
      });

      expect(mockSave).toHaveBeenCalled();
    });

    it("should handle both empty install and remove points", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: [],
        removePoints: [],
      });

      expect(mockSave).toHaveBeenCalled();
    });

    it("should process points with equipments", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: mockInstallPoints,
        removePoints: [],
      });

      // Should split text for equipment details
      expect(mockSplitTextToSize).toHaveBeenCalled();
    });
  });

  describe("PDF Generation - Formatting", () => {
    it("should sanitize filename", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      const eventWithSpecialChars: Event = {
        ...mockEvent,
        title: "Évènement @ Strasbourg / 2026!",
      };

      await generatePlanningPDF({
        event: eventWithSpecialChars,
        installPoints: [],
        removePoints: [],
      });

      // Le nom du fichier devrait contenir "planning_" et se terminer par ".pdf"
      // Les caractères spéciaux sont remplacés par des underscores
      expect(mockSave).toHaveBeenCalledWith(
        expect.stringMatching(/^planning_.+\.pdf$/)
      );
      
      // Vérifier que le nom ne contient pas de caractères spéciaux
      const filename = mockSave.mock.calls[0][0];
      expect(filename).not.toMatch(/[@\/!àéè]/);
    });

    it("should use splitTextToSize for long text", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: mockInstallPoints,
        removePoints: [],
      });

      expect(mockSplitTextToSize).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Number)
      );
    });

    it("should set various font sizes", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: mockInstallPoints,
        removePoints: [],
      });

      expect(mockSetFontSize).toHaveBeenCalled();
    });

    it("should draw rectangles for tables", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: mockInstallPoints,
        removePoints: [],
      });

      expect(mockRect).toHaveBeenCalled();
    });
  });

  describe("PDF Generation - Multiple Pages", () => {
    it("should handle many points without error", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      // Create many points to potentially trigger pagination
      const manyPoints: PointOfInterest[] = Array.from({ length: 30 }, (_, i) => ({
        id: i + 100,
        name: `Point ${i}`,
        lat: 48.5734,
        lng: 7.7521,
        eventId: 1,
        expectedInstall: "2026-05-14T06:00:00.000Z",
        equipments: [
          {
            id: i + 100,
            type: { id: 1, name: "Barrière" },
            elements: 10,
            elementLength: 2,
            poiId: i + 100,
          },
        ],
      }));

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: manyPoints,
        removePoints: [],
      });

      expect(mockSave).toHaveBeenCalled();
    });
  });

  describe("PDF Generation - Edge Cases", () => {
    it("should handle points without equipments", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      const pointsWithoutEquipments: PointOfInterest[] = [
        {
          id: 4,
          name: "Point D",
          lat: 48.5734,
          lng: 7.7521,
          eventId: 1,
          expectedInstall: "2026-05-14T06:00:00.000Z",
          equipments: [],
        },
      ];

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: pointsWithoutEquipments,
        removePoints: [],
      });

      expect(mockSave).toHaveBeenCalled();
    });

    it("should handle points without address", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      const pointsWithoutAddress: PointOfInterest[] = [
        {
          id: 5,
          name: "Point E",
          lat: 48.5734,
          lng: 7.7521,
          eventId: 1,
          expectedInstall: "2026-05-14T06:00:00.000Z",
          equipments: [],
        },
      ];

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: pointsWithoutAddress,
        removePoints: [],
      });

      expect(mockSave).toHaveBeenCalled();
    });

    it("should handle points without dates", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      const pointsWithoutDate: PointOfInterest[] = [
        {
          id: 6,
          name: "Point F",
          lat: 48.5734,
          lng: 7.7521,
          eventId: 1,
          equipments: [],
        },
      ];

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: pointsWithoutDate,
        removePoints: [],
      });

      expect(mockSave).toHaveBeenCalled();
    });

    it("should handle equipments without type name", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      const pointsWithoutTypeName: PointOfInterest[] = [
        {
          id: 8,
          name: "Point H",
          lat: 48.5734,
          lng: 7.7521,
          eventId: 1,
          expectedInstall: "2026-05-14T06:00:00.000Z",
          equipments: [
            {
              id: 8,
              type: { id: 1 } as any,
              elements: 5,
              poiId: 8,
            },
          ],
        },
      ];

      await generatePlanningPDF({
        event: mockEvent,
        installPoints: pointsWithoutTypeName,
        removePoints: [],
      });

      expect(mockSave).toHaveBeenCalled();
    });

    it("should handle invalid event data", async () => {
      const { generatePlanningPDF } = await import("~/components/export/GeneratePDFPlanign");

      const invalidEvent = {
        id: 0,
        title: "",
        startDate: "",
        endDate: "",
      } as Event;

      await generatePlanningPDF({
        event: invalidEvent,
        installPoints: [],
        removePoints: [],
      });

      expect(mockSave).toHaveBeenCalled();
    });
  });
});
