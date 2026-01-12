import type { jsPDF } from "jspdf";

interface TeamAction {
  equipmentId: number;
  type: "INSTALL" | "REMOVE";
  at: Date | string;
  equipment: {
    id: number;
    poiId: number;
    elements: number;
    elementLength?: number | null;
    installAt?: Date | string | null;
    removeAt?: Date | string | null;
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
      status?: "PENDING" | "DONE";
      expectedInstall?: Date | string | null;
      expectedRemove?: Date | string | null;
    };
  };
}

interface GroupedPoint {
  poi: TeamAction["equipment"]["poi"];
  actions: TeamAction[];
}

const PAGE_WIDTH = 210;
const PAGE_MARGIN = 12;

const formatDate = (value?: string | Date) => {
  if (!value) return "Non planifié";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Non planifié";
  return date.toLocaleString("fr-FR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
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
  pdf.text("Plan des points à sécuriser", PAGE_MARGIN, y);
  y += 8;

  // Dimensions de l'image
  const mapWidth = PAGE_WIDTH - 2 * PAGE_MARGIN;
  const mapHeight = 100;

  // Ajouter l'image capturée
  pdf.addImage(mapImageUrl, "PNG", PAGE_MARGIN, y, mapWidth, mapHeight);

  return y + mapHeight + 10;
}

/**
 * Dessine la liste chronologique des interventions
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
  pdf.text("Liste chronologique des interventions", PAGE_MARGIN, y);
  y += 10;

  groupedPoints.forEach((point, index) => {
    const pointNumber = index + 1;

    ({ y } = ensureSpace(pdf, y, 25));

    // En-tête du point
    pdf.setFontSize(11);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(0, 0, 0);
    pdf.setFillColor(230, 230, 230);
    pdf.rect(PAGE_MARGIN, y, PAGE_WIDTH - 2 * PAGE_MARGIN, 8, "F");
    pdf.text(
      `${pointNumber}. ${point.poi.name}`,
      PAGE_MARGIN + 2,
      y + 5,
    );
    y += 10;

    // Adresse
    if (point.poi.address) {
      pdf.setFontSize(9);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(80, 80, 80);
      pdf.text(`Adresse : ${point.poi.address}`, PAGE_MARGIN + 4, y);
      y += 5;
    }

    pdf.setTextColor(0, 0, 0);

    // Liste des actions
    point.actions.forEach((action, actionIndex) => {
      ({ y } = ensureSpace(pdf, y, 15));

      const actionLabel = action.type === "INSTALL" ? "Mise en place" : "Retrait";
      const datePrefix = action.type === "INSTALL" ? "prévue le" : "prévu le";
      const equipmentName = action.equipment.type.name;
      const quantity = action.equipment.elements;
      const size = action.equipment.elementLength
        ? ` (${action.equipment.elementLength}m)`
        : "";
      const dateStr = formatDate(action.at);

      const bullet = actionIndex + 1;
      pdf.setFontSize(10);
      pdf.setFont("helvetica", "normal");
      pdf.text(
        `   ${bullet}. ${actionLabel} : ${equipmentName}${size} x${quantity}`,
        PAGE_MARGIN + 4,
        y + 3,
      );
      y += 6;
      pdf.setFontSize(8);
      pdf.setTextColor(100, 100, 100);
      pdf.text(`      ${datePrefix} ${dateStr}`, PAGE_MARGIN + 4, y);
      y += 7;
      pdf.setTextColor(0, 0, 0);
    });

    y += 4;
  });

  return y;
}

/**
 * Grouper les actions par POI et trier chronologiquement
 * Filtre les actions déjà réalisées (cochées = date 1982 ou POI avec status DONE)
 */
export function groupActionsByPOI(actions: TeamAction[]): GroupedPoint[] {
  const COMPLETED_DATE = new Date("1982-03-20T00:00:00.000Z");
  
  // Filtrer uniquement les actions non réalisées
  const pendingActions = actions.filter((action) => {
    // Si le POI a le status DONE, exclure toutes ses actions
    if (action.equipment.poi.status === "DONE") return false;
    
    // Vérifier si l'action est cochée (date mise à 1982)
    const poi = action.equipment.poi;
    if (action.type === "INSTALL") {
      // Si expectedInstall est 1982, l'action est cochée/réalisée
      if (poi.expectedInstall) {
        const installDate = new Date(poi.expectedInstall);
        if (installDate.getTime() === COMPLETED_DATE.getTime()) return false;
      }
    } else if (action.type === "REMOVE") {
      // Si expectedRemove est 1982, l'action est cochée/réalisée
      if (poi.expectedRemove) {
        const removeDate = new Date(poi.expectedRemove);
        if (removeDate.getTime() === COMPLETED_DATE.getTime()) return false;
      }
    }
    
    return true;
  });

  const pointsMap = new Map<
    number,
    {
      poi: TeamAction["equipment"]["poi"];
      actions: TeamAction[];
    }
  >();

  pendingActions.forEach((action) => {
    const poiId = action.equipment.poiId;
    if (!pointsMap.has(poiId)) {
      pointsMap.set(poiId, {
        poi: action.equipment.poi,
        actions: [],
      });
    }
    pointsMap.get(poiId)!.actions.push(action);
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
