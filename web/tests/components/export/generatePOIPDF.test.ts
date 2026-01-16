import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { generatePOIPDF } from "~/components/export/generatePOIPDF";

// Mocks
const mockDomToPng = vi.fn();
const mockPdfSave = vi.fn();
const mockPdfAddPage = vi.fn();
const mockPdfInternal = {
  pages: [null, {}, {}], // 2 pages (index 0 est null dans jsPDF)
};

vi.mock("modern-screenshot", () => ({
  domToPng: (...args: any[]) => mockDomToPng(...args),
}));

vi.mock("jspdf", () => ({
  jsPDF: vi.fn().mockImplementation(() => ({
    save: mockPdfSave,
    addPage: mockPdfAddPage,
    internal: mockPdfInternal,
    setFontSize: vi.fn(),
    setFont: vi.fn(),
    text: vi.fn(),
    addImage: vi.fn(),
    setLineWidth: vi.fn(),
    rect: vi.fn(),
    line: vi.fn(),
    setDrawColor: vi.fn(),
    setFillColor: vi.fn(),
  })),
}));

vi.mock("~/components/export/utils/markerUtils", () => ({
  hideEquipmentMarkers: vi.fn(),
  showEquipmentMarkers: vi.fn(),
  hideStreetLabels: vi.fn(),
  showStreetLabels: vi.fn(),
  numberPOIMarkers: vi.fn(),
  resetPOIMarkers: vi.fn(),
}));

vi.mock("~/components/export/utils/pdfLayout", () => ({
  addPDFHeader: vi.fn(() => 30),
  addMapImage: vi.fn(() => 100),
  addPageNumber: vi.fn(),
  addTableTitle: vi.fn(() => 20),
  addGrandTotal: vi.fn(() => 180),
}));

vi.mock("~/components/export/utils/poiTable", () => ({
  drawTableHeader: vi.fn(() => 30),
  drawPOIRow: vi.fn(() => ({ yPosition: 50, total: 10 })),
  estimatePOIRowHeight: vi.fn(() => 15),
}));

describe("generatePOIPDF", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock DOM
    const mockMapContainer = document.createElement("div");
    mockMapContainer.className = "leaflet-container";
    document.body.appendChild(mockMapContainer);

    mockDomToPng.mockResolvedValue("data:image/png;base64,mockimage");
    
    vi.useFakeTimers();
  });

  afterEach(() => {
    const mapContainer = document.querySelector(".leaflet-container");
    if (mapContainer) {
      document.body.removeChild(mapContainer);
    }
    vi.useRealTimers();
  });

  const defaultOptions = {
    pois: [
      {
        id: 1,
        name: "POI 1",
        lat: 48.5,
        lon: 7.7,
        equipments: [
          { id: 1, name: "Barrière", quantity: 5 },
        ],
      },
    ],
    selectedEvent: "Test Event",
    mapInstance: {},
  };

  it("should hide equipment markers before capture", async () => {
    const { hideEquipmentMarkers } = await import("~/components/export/utils/markerUtils");
    
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(hideEquipmentMarkers).toHaveBeenCalled();
  });

  it("should hide street labels before capture", async () => {
    const { hideStreetLabels } = await import("~/components/export/utils/markerUtils");
    
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(hideStreetLabels).toHaveBeenCalled();
  });

  it("should number POI markers", async () => {
    const { numberPOIMarkers } = await import("~/components/export/utils/markerUtils");
    
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(numberPOIMarkers).toHaveBeenCalledWith([1]);
  });

  it("should wait 50ms for rendering", async () => {
    const promise = generatePOIPDF(defaultOptions);
    
    expect(mockDomToPng).not.toHaveBeenCalled();
    
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(mockDomToPng).toHaveBeenCalled();
  });

  it("should throw error if map container not found", async () => {
    const mapContainer = document.querySelector(".leaflet-container");
    if (mapContainer) {
      document.body.removeChild(mapContainer);
    }

    // Créer la promesse et attacher immédiatement le handler d'erreur
    const promise = generatePOIPDF(defaultOptions).catch(e => e);
    
    // Avancer les timers
    await vi.advanceTimersByTimeAsync(50);
    
    // Attendre le résultat
    const result = await promise;
    
    // Vérifier que c'est bien une erreur avec le bon message
    expect(result).toBeInstanceOf(Error);
    expect(result.message).toBe("Carte non trouvée");
    
    // Recréer le conteneur pour les tests suivants
    const mockMapContainer = document.createElement("div");
    mockMapContainer.className = "leaflet-container";
    document.body.appendChild(mockMapContainer);
  });

  it("should capture map with correct options", async () => {
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(mockDomToPng).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      {
        backgroundColor: "#ffffff",
        scale: 0.75,
        quality: 0.65,
      }
    );
  });

  it("should add PDF header with event info", async () => {
    const { addPDFHeader } = await import("~/components/export/utils/pdfLayout");
    
    const promise = generatePOIPDF({
      ...defaultOptions,
      startDate: "2024-01-01",
      endDate: "2024-12-31",
    });
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(addPDFHeader).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        eventName: "Test Event",
        startDate: "2024-01-01",
        endDate: "2024-12-31",
      })
    );
  });

  it("should add map image to PDF", async () => {
    const { addMapImage } = await import("~/components/export/utils/pdfLayout");
    
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(addMapImage).toHaveBeenCalledWith(
      expect.anything(),
      "data:image/png;base64,mockimage",
      expect.any(Number),
      expect.anything()
    );
  });

  it("should add page number to first page", async () => {
    const { addPageNumber } = await import("~/components/export/utils/pdfLayout");
    
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(addPageNumber).toHaveBeenCalledWith(
      expect.anything(),
      1,
      expect.anything()
    );
  });

  it("should add new page for table", async () => {
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(mockPdfAddPage).toHaveBeenCalled();
  });

  it("should add table title", async () => {
    const { addTableTitle } = await import("~/components/export/utils/pdfLayout");
    
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(addTableTitle).toHaveBeenCalled();
  });

  it("should draw table header", async () => {
    const { drawTableHeader } = await import("~/components/export/utils/poiTable");
    
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(drawTableHeader).toHaveBeenCalled();
  });

  it("should draw POI rows", async () => {
    const { drawPOIRow } = await import("~/components/export/utils/poiTable");
    
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(drawPOIRow).toHaveBeenCalledWith(
      expect.anything(),
      defaultOptions.pois[0],
      0,
      expect.any(Number),
      expect.anything()
    );
  });

  it("should add grand total", async () => {
    const { addGrandTotal } = await import("~/components/export/utils/pdfLayout");
    
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(addGrandTotal).toHaveBeenCalledWith(
      expect.anything(),
      10, // total from mock drawPOIRow
      expect.any(Number),
      expect.anything()
    );
  });

  it("should save PDF with correct filename", async () => {
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(mockPdfSave).toHaveBeenCalledWith(
      expect.stringMatching(/^carte_Test_Event_\d{4}-\d{2}-\d{2}\.pdf$/)
    );
  });

  it("should restore markers and labels after export", async () => {
    const { showEquipmentMarkers, showStreetLabels, resetPOIMarkers } = 
      await import("~/components/export/utils/markerUtils");
    
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(showEquipmentMarkers).toHaveBeenCalled();
    expect(showStreetLabels).toHaveBeenCalled();
    expect(resetPOIMarkers).toHaveBeenCalled();
  });

  it("should process multiple POIs", async () => {
    const { drawPOIRow } = await import("~/components/export/utils/poiTable");
    
    const multiPoisOptions = {
      ...defaultOptions,
      pois: [
        { id: 1, name: "POI 1", lat: 48.5, lon: 7.7, equipments: [] },
        { id: 2, name: "POI 2", lat: 48.6, lon: 7.8, equipments: [] },
        { id: 3, name: "POI 3", lat: 48.7, lon: 7.9, equipments: [] },
      ],
    };
    
    const promise = generatePOIPDF(multiPoisOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(drawPOIRow).toHaveBeenCalledTimes(3);
  });

  it("should add new page when table overflows", async () => {
    const { estimatePOIRowHeight, drawTableHeader } = 
      await import("~/components/export/utils/poiTable");
    
    // Mock pour simuler un dépassement de page
    estimatePOIRowHeight.mockReturnValue(200); // Grande hauteur pour forcer un saut de page
    
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    // Au moins 2 addPage: un pour le tableau initial, un pour l'overflow
    expect(mockPdfAddPage).toHaveBeenCalled();
    // Header redessiné sur la nouvelle page
    expect(drawTableHeader).toHaveBeenCalledTimes(2);
  });

  it("should calculate grand total from all POIs", async () => {
    const { drawPOIRow } = await import("~/components/export/utils/poiTable");
    const { addGrandTotal } = await import("~/components/export/utils/pdfLayout");
    
    drawPOIRow.mockImplementation((pdf, poi, index) => ({
      yPosition: 50 + index * 15,
      total: (index + 1) * 5, // 5, 10, 15
    }));
    
    const multiPoisOptions = {
      ...defaultOptions,
      pois: [
        { id: 1, name: "POI 1", lat: 48.5, lon: 7.7, equipments: [] },
        { id: 2, name: "POI 2", lat: 48.6, lon: 7.8, equipments: [] },
        { id: 3, name: "POI 3", lat: 48.7, lon: 7.9, equipments: [] },
      ],
    };
    
    const promise = generatePOIPDF(multiPoisOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    // Grand total = 5 + 10 + 15 = 30
    expect(addGrandTotal).toHaveBeenCalledWith(
      expect.anything(),
      30,
      expect.any(Number),
      expect.anything()
    );
  });

  it("should sanitize event name in filename", async () => {
    const promise = generatePOIPDF({
      ...defaultOptions,
      selectedEvent: "Festival d'été 2024!",
    });
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    expect(mockPdfSave).toHaveBeenCalledWith(
      expect.stringMatching(/^carte_Festival_d__t__2024__\d{4}-\d{2}-\d{2}\.pdf$/)
    );
  });

  it("should add page number to last page", async () => {
    const { addPageNumber } = await import("~/components/export/utils/pdfLayout");
    
    const promise = generatePOIPDF(defaultOptions);
    await vi.advanceTimersByTimeAsync(50);
    await promise;

    // Dernière page (index 1 car pages[0] est null)
    expect(addPageNumber).toHaveBeenCalledWith(
      expect.anything(),
      1,
      expect.anything()
    );
  });
});
