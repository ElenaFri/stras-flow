import type { jsPDF } from "jspdf";

interface TeamAction {
  equipmentId: number;
  type: "INSTALL" | "REMOVE";
  at: Date | string;
  equipment: {
    id: number;
    lat: number;
    lon: number;
    elements: number;
    elementLength?: number | null;
    installAt?: Date | string | null;
    removeAt?: Date | string | null;
    typeId: number;
    type?: {
      id: number;
      name: string;
    };
  };
}

interface GroupedPoint {
  equipmentId: number;
  lat: number;
  lon: number;
  name: string;
  actions: TeamAction[];
}

const PAGE_WIDTH = 210;
const PAGE_MARGIN = 12;

const formatDate = (value?: string | Date) => {
  if (!value) return "Non planifié";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Non planifié";
  const formatted = date.toLocaleString("fr-FR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  // Ajouter 'à' entre la date et l'heure (ex: 02/10/2026 à 18:00)
  return formatted.replace(/ /, " à ");
};

function ensureSpace(
  pdf: jsPDF,
  currentY: number,
  needed: number,
): { y: number; newPage: boolean } {
  const PAGE_HEIGHT = 297;
  const bottomMargin = 20;

  if (currentY + needed > PAGE_HEIGHT - bottomMargin) {
    pdf.addPage();
    return { y: PAGE_MARGIN, newPage: true };
  }
  return { y: currentY, newPage: false };
}

/**
 * Ajoute l'image de la carte capturée au PDF
 */
export function addTeamMapImage(
  pdf: jsPDF,
  mapImageUrl: string,
  startY: number,
): number {
  let y = startY;

  ({ y } = ensureSpace(pdf, y, 100));

  pdf.setFontSize(12);
  pdf.setFont("helvetica", "bold");
  pdf.text("Plan des interventions", PAGE_MARGIN, y);
  y += 8;

  // Dimensions de l'image
  const mapWidth = PAGE_WIDTH - 2 * PAGE_MARGIN;
  const mapHeight = 100;

  // Ajouter l'image capturée
  pdf.addImage(mapImageUrl, "PNG", PAGE_MARGIN, y, mapWidth, mapHeight);

  return y + mapHeight + 10;
}

/**
 * Dessine la liste chronologique des équipements à placer
 */
export function drawChronologicalList(
  pdf: jsPDF,
  groupedPoints: GroupedPoint[],
  startY: number,
): number {
  let y = startY;

  ({ y } = ensureSpace(pdf, y, 16));
  pdf.setFontSize(12);
  pdf.setFont("helvetica", "bold");
  pdf.text("Équipements à traiter (dans l'ordre)", PAGE_MARGIN, y);
  y += 10;

  // Créer une liste plate de toutes les actions triées chronologiquement
  const allActions: Array<{
    action: TeamAction;
    equipmentNumber: number;
  }> = [];

  groupedPoints.forEach((point) => {
    point.actions.forEach((action) => {
      allActions.push({
        action,
        equipmentNumber: 0, // sera défini après le tri
      });
    });
  });

  // Trier toutes les actions par date
  allActions.sort((a, b) => {
    const dateA = new Date(a.action.at).getTime();
    const dateB = new Date(b.action.at).getTime();
    return dateA - dateB;
  });

  // Assigner les numéros d'équipement
  allActions.forEach((item, index) => {
    item.equipmentNumber = index + 1;
  });

  // Afficher chaque équipement dans l'ordre chronologique
  allActions.forEach((item) => {
    ({ y } = ensureSpace(pdf, y, 20));

    const { action, equipmentNumber } = item;
    const actionLabel = action.type === "INSTALL" ? "Mise en place" : "Retrait";
    const datePrefix = action.type === "INSTALL" ? "prévue le" : "prévu le";
    const equipmentName = action.equipment?.type?.name || "Équipement inconnu";
    const quantity = action.equipment?.elements || 0;
    const size = action.equipment?.elementLength
      ? ` (${action.equipment.elementLength}m)`
      : "";
    const dateStr = formatDate(action.at);
    const equipmentLocation = `${action.equipment.lat.toFixed(6)}, ${action.equipment.lon.toFixed(6)}`;

    // Numéro et équipement
    pdf.setFontSize(10);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(0, 0, 0);
    pdf.text(
      `${equipmentNumber}. ${actionLabel} : ${equipmentName}${size} x${quantity}`,
      PAGE_MARGIN,
      y,
    );
    y += 5;

    // Coordonnées et date
    pdf.setFontSize(9);
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(60, 60, 60);
    pdf.text(`Coordonnées : ${equipmentLocation}`, PAGE_MARGIN + 4, y);
    y += 4;

    pdf.setFontSize(8);
    pdf.setTextColor(100, 100, 100);
    pdf.text(`${datePrefix} ${dateStr}`, PAGE_MARGIN + 4, y);
    y += 8;
    
    pdf.setTextColor(0, 0, 0);
  });

  return y;
}

/**
 * Grouper les actions par POI et trier chronologiquement
 * Filtre les actions déjà réalisées (cochées = date 1982 ou POI avec status DONE)
 */
export function groupActionsByPOI(actions: TeamAction[]): GroupedPoint[] {
  // Filtrer uniquement les actions valides (avec équipement)
  const pendingActions = actions.filter((action) => {
    if (!action || !action.equipment) return false;
    const eq = action.equipment;
    return eq.id && typeof eq.lat === 'number' && typeof eq.lon === 'number';
  });

  const pointsMap = new Map<
    number,
    {
      equipmentId: number;
      lat: number;
      lon: number;
      name: string;
      actions: TeamAction[];
    }
  >();

  pendingActions.forEach((action) => {
    const equipmentId = action.equipment.id;
    if (!pointsMap.has(equipmentId)) {
      const typeName = action.equipment.type?.name || action.equipment.typeId 
        ? `Type #${action.equipment.typeId}` 
        : 'Équipement';
      pointsMap.set(equipmentId, {
        equipmentId,
        lat: action.equipment.lat,
        lon: action.equipment.lon,
        name: typeName,
        actions: [],
      });
    }
    pointsMap.get(equipmentId)!.actions.push(action);
  });

  // Trier les actions de chaque point chronologiquement
  pointsMap.forEach((point) => {
    point.actions.sort((a, b) => {
      const dateA = new Date(a.at).getTime();
      const dateB = new Date(b.at).getTime();
      return dateA - dateB;
    });
  });

  return Array.from(pointsMap.values());
}
