import type { jsPDF } from "jspdf";

export interface PDFHeaderOptions {
  eventName: string;
  startDate?: string;
  endDate?: string;
  pageWidth: number;
  margin: number;
}

export interface PDFDimensions {
  pageWidth: number;
  pageHeight: number;
  margin: number;
}

/**
 * Ajoute l'en-tête du PDF avec le titre de l'événement et les dates
 */
export function addPDFHeader(
  pdf: jsPDF,
  options: PDFHeaderOptions,
): number {
  const { eventName, startDate, endDate, pageWidth, margin } = options;
  let yPosition = margin;

  // Titre de la manifestation
  pdf.setFontSize(20);
  pdf.setTextColor(0, 0, 0);
  pdf.text(eventName, pageWidth / 2, yPosition, { align: "center" });
  yPosition += 8;

  // Dates de l'événement (sous-titre)
  if (startDate || endDate) {
    pdf.setFontSize(12);
    pdf.setTextColor(80, 80, 80);
    const formatDate = (dateStr: string) => {
      const date = new Date(dateStr);
      return date.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    };
    let dateText = "";
    if (startDate && endDate) {
      dateText = `Du ${formatDate(startDate)} au ${formatDate(endDate)}`;
    } else if (startDate) {
      dateText = `À partir du ${formatDate(startDate)}`;
    } else if (endDate) {
      dateText = `Jusqu'au ${formatDate(endDate)}`;
    }
    pdf.text(dateText, pageWidth / 2, yPosition, { align: "center" });
    yPosition += 10;
  } else {
    yPosition += 4;
  }

  // Ligne sous le titre
  pdf.setDrawColor(0, 0, 0);
  pdf.setLineWidth(0.5);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 4;

  // Date de génération
  pdf.setFontSize(9);
  pdf.setTextColor(100, 100, 100);
  const date = new Date().toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  pdf.text(`Document généré le ${date}`, margin, yPosition);
  yPosition += 10;

  return yPosition;
}

/**
 * Ajoute l'image de la carte au PDF
 */
export function addMapImage(
  pdf: jsPDF,
  dataUrl: string,
  yPosition: number,
  dimensions: PDFDimensions,
): number {
  const { pageWidth, margin } = dimensions;
  const mapHeight = 130;
  const mapWidth = pageWidth - 2 * margin;

  pdf.addImage(dataUrl, "PNG", margin, yPosition, mapWidth, mapHeight);
  return yPosition + mapHeight + 5;
}

/**
 * Ajoute un numéro de page
 */
export function addPageNumber(
  pdf: jsPDF,
  pageNumber: number,
  dimensions: PDFDimensions,
): void {
  const { pageWidth, pageHeight, margin } = dimensions;
  pdf.setFontSize(9);
  pdf.setTextColor(120, 120, 120);
  pdf.text(`Page ${pageNumber}`, pageWidth - margin - 15, pageHeight - 10);
}

/**
 * Ajoute le titre "Points d'intérêt" pour la section tableau
 */
export function addTableTitle(
  pdf: jsPDF,
  yPosition: number,
  margin: number,
): number {
  pdf.setFontSize(14);
  pdf.setTextColor(0, 0, 0);
  pdf.text("Points d'intérêt", margin, yPosition);
  return yPosition + 15;
}

/**
 * Ajoute le total général au PDF
 */
export function addGrandTotal(
  pdf: jsPDF,
  total: number,
  yPosition: number,
  dimensions: PDFDimensions,
): number {
  const { pageWidth, margin } = dimensions;

  yPosition += 2;
  pdf.setDrawColor(0, 0, 0);
  pdf.setLineWidth(0.8);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 6;
  pdf.setFontSize(14);
  pdf.setTextColor(0, 0, 0);
  pdf.setFont("helvetica", "bold");
  pdf.text(`TOTAL GÉNÉRAL: ${total} équipements`, margin, yPosition);
  pdf.setFont("helvetica", "normal");

  return yPosition;
}
