import type { jsPDF } from "jspdf";

export interface POI {
  id: number;
  name: string;
  address?: string;
  zipCode?: string;
  city?: string;
  comment?: string;
  photos?: Array<{ id: number }>;
  equipments?: Array<{
    id: number;
    typeId: number;
    elements: number;
    type?: { name: string };
  }>;
}

export interface TableDimensions {
  pageWidth: number;
  pageHeight: number;
  margin: number;
  startX: number;
  colWidths: number[];
}

/**
 * Dessine l'en-tête du tableau des POIs
 */
export function drawTableHeader(
  pdf: jsPDF,
  y: number,
  dimensions: TableDimensions,
): number {
  const { pageWidth, margin, startX, colWidths } = dimensions;

  pdf.setDrawColor(0, 0, 0);
  pdf.setLineWidth(0.3);
  pdf.setFillColor(240, 240, 240);
  pdf.rect(startX, y - 6, pageWidth - 2 * margin, 8, "FD");
  pdf.setFontSize(9);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(0, 0, 0);
  
  pdf.text("N°", startX + 2, y);
  pdf.text("Nom POI", startX + colWidths[0] + 2, y);
  pdf.text("Adresse", startX + colWidths[0] + colWidths[1] + 2, y);
  pdf.text(
    "Commentaire",
    startX + colWidths[0] + colWidths[1] + colWidths[2] + 2,
    y,
  );
  pdf.text(
    "Photos",
    startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 2,
    y,
  );
  pdf.text(
    "Équipements",
    startX +
      colWidths[0] +
      colWidths[1] +
      colWidths[2] +
      colWidths[3] +
      colWidths[4] +
      2,
    y,
  );
  pdf.text(
    "Qté",
    startX +
      colWidths[0] +
      colWidths[1] +
      colWidths[2] +
      colWidths[3] +
      colWidths[4] +
      colWidths[5] +
      2,
    y,
  );
  
  pdf.setFont("helvetica", "normal");
  return y + 8;
}

/**
 * Dessine une ligne de POI dans le tableau
 */
export function drawPOIRow(
  pdf: jsPDF,
  poi: POI,
  index: number,
  yPosition: number,
  dimensions: TableDimensions,
): { yPosition: number; total: number } {
  const { pageWidth, margin, startX, colWidths } = dimensions;
  const rowStartY = yPosition;

  // N°
  pdf.setFontSize(9);
  pdf.setTextColor(0, 0, 0);
  pdf.text((index + 1).toString(), startX + 2, yPosition);

  // Nom du POI
  const poiNameLines = pdf.splitTextToSize(poi.name, colWidths[1] - 4);
  pdf.text(poiNameLines, startX + colWidths[0] + 2, yPosition);

  // Adresse complète
  let fullAddress = poi.address || "";
  if (poi.zipCode || poi.city) {
    const locationParts = [poi.zipCode, poi.city].filter(Boolean).join(" ");
    fullAddress = fullAddress
      ? `${fullAddress}, ${locationParts}`
      : locationParts;
  }
  fullAddress = fullAddress || "-";
  const addressLines = pdf.splitTextToSize(fullAddress, colWidths[2] - 4);
  pdf.text(addressLines, startX + colWidths[0] + colWidths[1] + 2, yPosition);

  // Commentaire
  const comment = poi.comment || "-";
  const commentLines = pdf.splitTextToSize(comment, colWidths[3] - 4);
  pdf.text(
    commentLines,
    startX + colWidths[0] + colWidths[1] + colWidths[2] + 2,
    yPosition,
  );

  // Nombre de photos
  const photoCount = (poi.photos && poi.photos.length) || 0;
  pdf.text(
    photoCount.toString(),
    startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 2,
    yPosition,
  );

  // Calculer la hauteur nécessaire pour les champs multi-lignes
  const nameHeight = poiNameLines.length * 4.5;
  const addressHeight = addressLines.length * 4.5;
  const commentHeight = commentLines.length * 4.5;
  const textMaxHeight = Math.max(nameHeight, addressHeight, commentHeight);

  // Équipements et Quantités
  let eqY = yPosition;
  let poiTotal = 0;
  if (poi.equipments && poi.equipments.length > 0) {
    poi.equipments.forEach((eq) => {
      const typeName = eq.type?.name || `Type #${eq.typeId}`;
      pdf.setFontSize(8);

      // Équipement
      const eqLines = pdf.splitTextToSize(typeName, colWidths[5] - 4);
      pdf.text(
        eqLines,
        startX +
          colWidths[0] +
          colWidths[1] +
          colWidths[2] +
          colWidths[3] +
          colWidths[4] +
          2,
        eqY,
      );

      // Éléments (au lieu de Quantité)
      pdf.text(
        eq.elements.toString(),
        startX +
          colWidths[0] +
          colWidths[1] +
          colWidths[2] +
          colWidths[3] +
          colWidths[4] +
          colWidths[5] +
          2,
        eqY,
      );

      eqY += Math.max(5, eqLines.length * 4.5);
      poiTotal += eq.elements;
    });
  } else {
    pdf.setFontSize(8);
    pdf.text(
      "-",
      startX +
        colWidths[0] +
        colWidths[1] +
        colWidths[2] +
        colWidths[3] +
        colWidths[4] +
        2,
      yPosition,
    );
    pdf.text(
      "-",
      startX +
        colWidths[0] +
        colWidths[1] +
        colWidths[2] +
        colWidths[3] +
        colWidths[4] +
        colWidths[5] +
        2,
      yPosition,
    );
  }

  // Calculer la hauteur de la ligne
  const equipmentHeight = eqY - rowStartY;
  const rowHeight = Math.max(equipmentHeight + 4, textMaxHeight + 6, 10);

  // Dessiner le cadre de la ligne
  pdf.rect(startX, rowStartY - 6, pageWidth - 2 * margin, rowHeight, "S");

  return {
    yPosition: rowStartY + rowHeight,
    total: poiTotal,
  };
}

/**
 * Calcule la hauteur estimée d'une ligne de POI
 */
export function estimatePOIRowHeight(poi: POI): number {
  return Math.max(15, (poi.equipments?.length || 0) * 6 + 12);
}
