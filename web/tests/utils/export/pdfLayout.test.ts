import { describe, it, expect, vi, beforeEach } from "vitest";
import { addPDFHeader, addPageNumber, addTableTitle } from "~/components/export/utils/pdfLayout";

// Mock jsPDF
const createMockPDF = () => ({
  setFontSize: vi.fn(),
  setTextColor: vi.fn(),
  setDrawColor: vi.fn(),
  setLineWidth: vi.fn(),
  text: vi.fn(),
  line: vi.fn(),
});

describe("pdfLayout utils", () => {
  describe("addPDFHeader", () => {
    let mockPDF: any;

    beforeEach(() => {
      mockPDF = createMockPDF();
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2025-01-15T10:30:00"));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("should add event name centered", () => {
      const result = addPDFHeader(mockPDF, {
        eventName: "Marché de Noël",
        pageWidth: 297,
        margin: 15,
      });

      expect(mockPDF.setFontSize).toHaveBeenCalledWith(20);
      expect(mockPDF.text).toHaveBeenCalledWith(
        "Marché de Noël",
        148.5,
        15,
        { align: "center" }
      );
      expect(typeof result).toBe("number");
    });

    it("should add date range when both dates provided", () => {
      addPDFHeader(mockPDF, {
        eventName: "Test Event",
        startDate: "2025-12-20T00:00:00",
        endDate: "2025-12-25T00:00:00",
        pageWidth: 297,
        margin: 15,
      });

      const dateCall = mockPDF.text.mock.calls.find((call) =>
        call[0].startsWith("Du ")
      );
      expect(dateCall).toBeTruthy();
      expect(dateCall[0]).toMatch(/Du \d{2}\/\d{2}\/\d{4} au \d{2}\/\d{2}\/\d{4}/);
    });

    it("should add start date only when endDate missing", () => {
      addPDFHeader(mockPDF, {
        eventName: "Test Event",
        startDate: "2025-12-20T00:00:00",
        pageWidth: 297,
        margin: 15,
      });

      const dateCall = mockPDF.text.mock.calls.find((call) =>
        call[0].startsWith("À partir du ")
      );
      expect(dateCall).toBeTruthy();
    });

    it("should add end date only when startDate missing", () => {
      addPDFHeader(mockPDF, {
        eventName: "Test Event",
        endDate: "2025-12-25T00:00:00",
        pageWidth: 297,
        margin: 15,
      });

      const dateCall = mockPDF.text.mock.calls.find((call) =>
        call[0].startsWith("Jusqu'au ")
      );
      expect(dateCall).toBeTruthy();
    });

    it("should add generation timestamp", () => {
      addPDFHeader(mockPDF, {
        eventName: "Test",
        pageWidth: 297,
        margin: 15,
      });

      const genCall = mockPDF.text.mock.calls.find((call) =>
        call[0].includes("Document généré le")
      );
      expect(genCall).toBeTruthy();
      expect(genCall[0]).toContain("15 janvier 2025");
    });

    it("should draw separator line", () => {
      addPDFHeader(mockPDF, {
        eventName: "Test",
        pageWidth: 297,
        margin: 15,
      });

      expect(mockPDF.setLineWidth).toHaveBeenCalledWith(0.5);
      expect(mockPDF.line).toHaveBeenCalled();
    });

    it("should return updated Y position", () => {
      const yPosition = addPDFHeader(mockPDF, {
        eventName: "Test",
        pageWidth: 297,
        margin: 15,
      });

      expect(yPosition).toBeGreaterThan(15); // Greater than initial margin
    });
  });

  describe("addPageNumber", () => {
    let mockPDF: any;

    beforeEach(() => {
      mockPDF = createMockPDF();
    });

    it("should add page number at bottom", () => {
      addPageNumber(mockPDF, 1, {
        pageWidth: 297,
        pageHeight: 210,
        margin: 15,
      });

      expect(mockPDF.setFontSize).toHaveBeenCalledWith(9);
      expect(mockPDF.text).toHaveBeenCalledWith(
        "Page 1",
        267, // pageWidth (297) - margin (15) - 15
        200  // pageHeight (210) - 10
      );
    });

    it("should format multi-digit page numbers", () => {
      addPageNumber(mockPDF, 42, {
        pageWidth: 297,
        pageHeight: 210,
        margin: 15,
      });

      expect(mockPDF.text).toHaveBeenCalledWith("Page 42", 267, 200);
    });
  });

  describe("addTableTitle", () => {
    let mockPDF: any;

    beforeEach(() => {
      mockPDF = createMockPDF();
    });

    it("should add Points d'intérêt title", () => {
      const yPosition = addTableTitle(mockPDF, 50, 15);

      expect(mockPDF.setFontSize).toHaveBeenCalledWith(14);
      expect(mockPDF.text).toHaveBeenCalledWith(
        "Points d'intérêt",
        15,
        50
      );
      expect(yPosition).toBeGreaterThan(50);
    });

    it("should return updated Y position", () => {
      const initialY = 50;
      const newY = addTableTitle(mockPDF, initialY, 15);

      expect(newY).toBeGreaterThan(initialY);
    });
  });
});
