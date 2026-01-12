import { jsPDF } from "jspdf";
import { domToPng } from "modern-screenshot";
import type { POI } from "../map/types";
import {
  hideEquipmentMarkers,
  showEquipmentMarkers,
  hideStreetLabels,
  showStreetLabels,
  numberPOIMarkers,
  resetPOIMarkers,
} from "./utils/markerUtils";
import {
  addPDFHeader,
  addMapImage,
  addPageNumber,
  addTableTitle,
  addGrandTotal,
} from "./utils/pdfLayout";
import {
  drawTableHeader,
  drawPOIRow,
  estimatePOIRowHeight,
} from "./utils/poiTable";

interface GeneratePDFOptions {
  pois: POI[];
  selectedEvent: string;
  mapInstance: any;
  startDate?: string;
  endDate?: string;
}

export async function generatePOIPDF({
  pois,
  selectedEvent,
  mapInstance: _mapInstance,
  startDate,
  endDate,
}: GeneratePDFOptions) {
  // Masquer les équipements et les labels de rues
  hideEquipmentMarkers();
  hideStreetLabels();

  // Masquer les contrôles de zoom pour la capture
  const zoomControls = document.querySelectorAll('.leaflet-control-zoom');
  zoomControls.forEach((control) => {
    (control as HTMLElement).style.display = 'none';
  });

  // Numéroter les POIs
  numberPOIMarkers(pois.map((poi) => poi.id));

  // Attendre le rendu avec requestAnimationFrame (plus rapide que setTimeout)
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  // Capture d'écran de la carte
  const mapContainer = document.querySelector(
    ".leaflet-container",
  ) as HTMLElement;
  if (!mapContainer) {
    throw new Error("Carte non trouvée");
  }

  const dataUrl = await domToPng(mapContainer, {
    backgroundColor: "#ffffff",
    scale: 0.75,
    quality: 0.65,
  });

  // Créer le PDF en mode paysage (A4)
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 297;
  const pageHeight = 210;
  const margin = 15;
  let yPosition = margin;

  // En-tête du PDF
  yPosition = addPDFHeader(pdf, {
    eventName: selectedEvent,
    startDate,
    endDate,
    pageWidth,
    margin,
  });

  // Ajouter la capture de carte
  yPosition = addMapImage(pdf, dataUrl, yPosition, {
    pageWidth,
    pageHeight,
    margin,
  });

  // Numéro de page 1
  addPageNumber(pdf, 1, { pageWidth, pageHeight, margin });

  // Nouvelle page pour le tableau
  pdf.addPage();
  yPosition = margin;

  // Titre "Points d'intérêt"
  yPosition = addTableTitle(pdf, yPosition, margin);

  // Configuration du tableau
  const colWidths = [10, 30, 40, 70, 12, 50, 13];
  const startX = margin;
  const tableDimensions = {
    pageWidth,
    pageHeight,
    margin,
    startX,
    colWidths,
  };

  // En-tête du tableau
  yPosition = drawTableHeader(pdf, yPosition, tableDimensions);

  let grandTotal = 0;
  pois.forEach((poi, index) => {
    // Vérifier si on a assez d'espace
    const estimatedHeight = estimatePOIRowHeight(poi);
    if (yPosition + estimatedHeight > pageHeight - 20) {
      // Numéroter la page avant de changer
      const currentPage = pdf.internal.pages.length - 1;
      addPageNumber(pdf, currentPage, { pageWidth, pageHeight, margin });

      pdf.addPage();
      yPosition = margin;

      // Redessiner l'en-tête du tableau sur la nouvelle page
      yPosition = drawTableHeader(pdf, yPosition, tableDimensions);
    }

    const result = drawPOIRow(pdf, poi, index, yPosition, tableDimensions);
    yPosition = result.yPosition;
    grandTotal += result.total;
  });

  // Total général
  if (yPosition > pageHeight - 20) {
    const currentPage = pdf.internal.pages.length - 1;
    addPageNumber(pdf, currentPage, { pageWidth, pageHeight, margin });

    pdf.addPage();
    yPosition = margin;
  }

  yPosition = addGrandTotal(pdf, grandTotal, yPosition, {
    pageWidth,
    pageHeight,
    margin,
  });

  // Numéroter la dernière page
  const lastPage = pdf.internal.pages.length - 1;
  addPageNumber(pdf, lastPage, { pageWidth, pageHeight, margin });

  // Sauvegarder le PDF
  const fileName = `carte_${selectedEvent.replace(/[^a-z0-9]/gi, "_")}_${new Date().toISOString().split("T")[0]}.pdf`;
  pdf.save(fileName);
  // Restaurer les contrôles de zoom
  zoomControls.forEach((control) => {
    (control as HTMLElement).style.display = '';
  });
  // Restaurer l'affichage
  showEquipmentMarkers();
  showStreetLabels();
  resetPOIMarkers();
}
