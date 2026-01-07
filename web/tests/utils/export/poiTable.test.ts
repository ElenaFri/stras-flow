import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  estimatePOIRowHeight,
  drawTableHeader,
  drawPOIRow,
} from "~/components/export/utils/poiTable";
import type { POI, TableDimensions } from "~/components/export/utils/poiTable";
import type { jsPDF } from "jspdf";

describe("poiTable utils", () => {
  describe("estimatePOIRowHeight", () => {
    it("should return minimum height of 15 for POI with no equipments", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
      };

      const height = estimatePOIRowHeight(poi);
      expect(height).toBe(15);
    });

    it("should return minimum height for empty equipments array", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        equipments: [],
      };

      const height = estimatePOIRowHeight(poi);
      expect(height).toBe(15);
    });

    it("should calculate height based on equipment count", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        equipments: [
          { id: 1, typeId: 1, elements: 5 },
          { id: 2, typeId: 2, elements: 3 },
        ],
      };

      // 2 equipments * 6 + 12 = 24
      const height = estimatePOIRowHeight(poi);
      expect(height).toBe(24);
    });

    it("should handle single equipment", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        equipments: [{ id: 1, typeId: 1, elements: 10 }],
      };

      // 1 equipment * 6 + 12 = 18
      const height = estimatePOIRowHeight(poi);
      expect(height).toBe(18);
    });

    it("should handle many equipments", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        equipments: [
          { id: 1, typeId: 1, elements: 1 },
          { id: 2, typeId: 2, elements: 1 },
          { id: 3, typeId: 3, elements: 1 },
          { id: 4, typeId: 4, elements: 1 },
          { id: 5, typeId: 5, elements: 1 },
        ],
      };

      // 5 equipments * 6 + 12 = 42
      const height = estimatePOIRowHeight(poi);
      expect(height).toBe(42);
    });

    it("should always return at least 15", () => {
      // Even with 0 equipments explicitly
      const poi: POI = {
        id: 1,
        name: "Test POI",
        equipments: [],
      };

      const height = estimatePOIRowHeight(poi);
      expect(height).toBeGreaterThanOrEqual(15);
    });

    it("should handle POI with all optional fields", () => {
      const poi: POI = {
        id: 1,
        name: "Complete POI",
        address: "123 Main St",
        zipCode: "67000",
        city: "Strasbourg",
        comment: "Test comment",
        photos: [{ id: 1 }, { id: 2 }],
        equipments: [
          { id: 1, typeId: 1, elements: 5, type: { name: "Barrière" } },
        ],
      };

      // 1 equipment * 6 + 12 = 18
      const height = estimatePOIRowHeight(poi);
      expect(height).toBe(18);
    });
  });

  describe("drawTableHeader", () => {
    let mockPdf: any;
    let dimensions: TableDimensions;

    beforeEach(() => {
      mockPdf = {
        setDrawColor: vi.fn(),
        setLineWidth: vi.fn(),
        setFillColor: vi.fn(),
        rect: vi.fn(),
        setFontSize: vi.fn(),
        setFont: vi.fn(),
        setTextColor: vi.fn(),
        text: vi.fn(),
      };

      dimensions = {
        pageWidth: 210,
        pageHeight: 297,
        margin: 10,
        startX: 10,
        colWidths: [10, 30, 40, 50, 20, 30, 15],
      };
    });

    it("should draw table header with correct styling", () => {
      const y = 50;
      const result = drawTableHeader(mockPdf as unknown as jsPDF, y, dimensions);

      expect(mockPdf.setDrawColor).toHaveBeenCalledWith(0, 0, 0);
      expect(mockPdf.setLineWidth).toHaveBeenCalledWith(0.3);
      expect(mockPdf.setFillColor).toHaveBeenCalledWith(240, 240, 240);
      expect(mockPdf.rect).toHaveBeenCalledWith(10, 44, 190, 8, "FD");
      expect(mockPdf.setFontSize).toHaveBeenCalledWith(9);
      expect(mockPdf.setFont).toHaveBeenCalledWith("helvetica", "bold");
      expect(mockPdf.setTextColor).toHaveBeenCalledWith(0, 0, 0);

      // Vérifier que tous les en-têtes sont dessinés
      expect(mockPdf.text).toHaveBeenCalledWith("N°", 12, 50);
      expect(mockPdf.text).toHaveBeenCalledWith("Nom POI", expect.any(Number), 50);
      expect(mockPdf.text).toHaveBeenCalledWith("Adresse", expect.any(Number), 50);
      expect(mockPdf.text).toHaveBeenCalledWith("Commentaire", expect.any(Number), 50);
      expect(mockPdf.text).toHaveBeenCalledWith("Photos", expect.any(Number), 50);
      expect(mockPdf.text).toHaveBeenCalledWith("Équipements", expect.any(Number), 50);
      expect(mockPdf.text).toHaveBeenCalledWith("Qté", expect.any(Number), 50);

      // Vérifier que la police normale est restaurée
      expect(mockPdf.setFont).toHaveBeenCalledWith("helvetica", "normal");

      // Vérifier que la nouvelle position Y est retournée
      expect(result).toBe(58); // y + 8
    });

    it("should return correct new Y position", () => {
      const result = drawTableHeader(mockPdf as unknown as jsPDF, 100, dimensions);
      expect(result).toBe(108);
    });
  });

  describe("drawPOIRow", () => {
    let mockPdf: any;
    let dimensions: TableDimensions;

    beforeEach(() => {
      mockPdf = {
        setFontSize: vi.fn(),
        setTextColor: vi.fn(),
        text: vi.fn(),
        splitTextToSize: vi.fn((text, width) => [text]), // Par défaut, pas de split
        rect: vi.fn(),
      };

      dimensions = {
        pageWidth: 210,
        pageHeight: 297,
        margin: 10,
        startX: 10,
        colWidths: [10, 30, 40, 50, 20, 30, 15],
      };
    });

    it("should draw POI row with basic information", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        address: "123 Main St",
      };

      const result = drawPOIRow(mockPdf as unknown as jsPDF, poi, 0, 50, dimensions);

      expect(mockPdf.setFontSize).toHaveBeenCalledWith(9);
      expect(mockPdf.text).toHaveBeenCalledWith("1", 12, 50); // Index + 1
      expect(mockPdf.text).toHaveBeenCalledWith(["Test POI"], expect.any(Number), 50);
      expect(result.yPosition).toBeGreaterThan(50);
      expect(result.total).toBe(0); // Pas d'équipements
    });

    it("should handle POI with equipments", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        equipments: [
          { id: 1, typeId: 1, elements: 5, type: { name: "Barrière" } },
          { id: 2, typeId: 2, elements: 3, type: { name: "Cone" } },
        ],
      };

      const result = drawPOIRow(mockPdf as unknown as jsPDF, poi, 0, 50, dimensions);

      // Vérifier que les équipements sont dessinés
      expect(mockPdf.text).toHaveBeenCalledWith(["Barrière"], expect.any(Number), expect.any(Number));
      expect(mockPdf.text).toHaveBeenCalledWith("5", expect.any(Number), expect.any(Number));
      expect(mockPdf.text).toHaveBeenCalledWith(["Cone"], expect.any(Number), expect.any(Number));
      expect(mockPdf.text).toHaveBeenCalledWith("3", expect.any(Number), expect.any(Number));

      // Vérifier le total
      expect(result.total).toBe(8); // 5 + 3
    });

    it("should handle POI without equipments", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
      };

      const result = drawPOIRow(mockPdf as unknown as jsPDF, poi, 0, 50, dimensions);

      // Vérifier que "-" est affiché pour les équipements
      expect(mockPdf.text).toHaveBeenCalledWith("-", expect.any(Number), expect.any(Number));
      expect(result.total).toBe(0);
    });

    it("should format full address with zipCode and city", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        address: "123 Main St",
        zipCode: "67000",
        city: "Strasbourg",
      };

      drawPOIRow(mockPdf as unknown as jsPDF, poi, 0, 50, dimensions);

      // Vérifier que splitTextToSize est appelé avec l'adresse complète
      expect(mockPdf.splitTextToSize).toHaveBeenCalledWith(
        "123 Main St, 67000 Strasbourg",
        expect.any(Number)
      );
    });

    it("should handle POI with comment", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        comment: "Important comment here",
      };

      drawPOIRow(mockPdf as unknown as jsPDF, poi, 0, 50, dimensions);

      expect(mockPdf.splitTextToSize).toHaveBeenCalledWith(
        "Important comment here",
        expect.any(Number)
      );
    });

    it("should handle POI with photos", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        photos: [{ id: 1 }, { id: 2 }, { id: 3 }],
      };

      drawPOIRow(mockPdf as unknown as jsPDF, poi, 0, 50, dimensions);

      // Vérifier que le nombre de photos est affiché
      expect(mockPdf.text).toHaveBeenCalledWith("3", expect.any(Number), expect.any(Number));
    });

    it("should display 0 for POI without photos", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
      };

      drawPOIRow(mockPdf as unknown as jsPDF, poi, 0, 50, dimensions);

      expect(mockPdf.text).toHaveBeenCalledWith("0", expect.any(Number), expect.any(Number));
    });

    it("should draw rect around the row", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
      };

      const result = drawPOIRow(mockPdf as unknown as jsPDF, poi, 0, 50, dimensions);

      // Vérifier que le rectangle est dessiné
      expect(mockPdf.rect).toHaveBeenCalledWith(
        10, // startX
        44, // rowStartY - 6
        190, // pageWidth - 2 * margin
        expect.any(Number), // rowHeight
        "S"
      );
    });

    it("should handle equipment without type name", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
        equipments: [{ id: 1, typeId: 99, elements: 5 }],
      };

      drawPOIRow(mockPdf as unknown as jsPDF, poi, 5, 50, dimensions);

      // Vérifier que le type par défaut est utilisé
      expect(mockPdf.text).toHaveBeenCalledWith(["Type #99"], expect.any(Number), expect.any(Number));
    });

    it("should calculate correct index display", () => {
      const poi: POI = {
        id: 1,
        name: "Test POI",
      };

      drawPOIRow(mockPdf as unknown as jsPDF, poi, 5, 50, dimensions);

      // Index 5 devrait afficher "6" (index + 1)
      expect(mockPdf.text).toHaveBeenCalledWith("6", 12, 50);
    });
  });
});
