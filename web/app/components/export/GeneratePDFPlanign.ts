import { jsPDF } from "jspdf";
import { addPDFHeader, addPageNumber } from "./utils/pdfLayout";
import type { Event } from "~/types/calendar";

interface TeamPlanning {
    teamId: number;
    teamName: string;
    actions: TeamAction[];
}

interface TeamAction {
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
}

interface GeneratePlanningPDFOptions {
    event: Event;
    teamPlanning: TeamPlanning;
}

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const PAGE_MARGIN = 12;

const sanitizeFileName = (value: string) =>
    value.replace(/[^a-z0-9]/gi, "_").toLowerCase();

const formatDate = (value?: string | Date) => {
    if (!value) return "Non planifie";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Non planifie";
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
    if (currentY + needed <= PAGE_HEIGHT - PAGE_MARGIN) {
        return { y: currentY, newPage: false };
    }
    pdf.addPage();
    return { y: PAGE_MARGIN, newPage: false };
}

// Grouper les actions par POI et trier chronologiquement
function groupActionsByPOI(actions: TeamAction[]) {
    const pointsMap = new Map<number, {
        poi: TeamAction['equipment']['poi'];
        actions: TeamAction[];
    }>();

    actions.forEach(action => {
        const poiId = action.equipment.poiId;
        if (!pointsMap.has(poiId)) {
            pointsMap.set(poiId, {
                poi: action.equipment.poi,
                actions: []
            });
        }
        pointsMap.get(poiId)!.actions.push(action);
    });

    // Trier les actions de chaque point chronologiquement
    pointsMap.forEach(point => {
        point.actions.sort((a, b) => {
            const dateA = new Date(a.at).getTime();
            const dateB = new Date(b.at).getTime();
            return dateA - dateB;
        });
    });

    return Array.from(pointsMap.values());
}

// Dessiner un plan simple des points avec numéros
function drawSimpleMap(pdf: jsPDF, points: Array<{ poi: TeamAction['equipment']['poi']; pointNumber: number }>, startY: number): number {
    let y = startY;
    const startX = PAGE_MARGIN;

    ({ y } = ensureSpace(pdf, y, 80));
    
    pdf.setFontSize(12);
    pdf.setFont("helvetica", "bold");
    pdf.text("Plan des points d'intervention", startX, y);
    y += 8;

    // Calculer les limites de la carte
    const lats = points.map(p => p.poi.lat);
    const lons = points.map(p => p.poi.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);

    // Dimensions de la zone de carte
    const mapWidth = PAGE_WIDTH - 2 * PAGE_MARGIN;
    const mapHeight = 60;

    // Dessiner le cadre de la carte
    pdf.setDrawColor(100, 100, 100);
    pdf.setLineWidth(0.5);
    pdf.rect(startX, y, mapWidth, mapHeight);

    // Ajouter un fond gris clair
    pdf.setFillColor(250, 250, 250);
    pdf.rect(startX, y, mapWidth, mapHeight, "F");
    pdf.rect(startX, y, mapWidth, mapHeight, "S");

    // Fonction pour convertir lat/lon en coordonnées sur le plan
    const latRange = maxLat - minLat || 0.01;
    const lonRange = maxLon - minLon || 0.01;
    const toMapX = (lon: number) => startX + 5 + ((lon - minLon) / lonRange) * (mapWidth - 10);
    const toMapY = (lat: number) => y + mapHeight - 5 - ((lat - minLat) / latRange) * (mapHeight - 10);

    // Dessiner les points
    pdf.setFillColor(220, 50, 50);
    pdf.setDrawColor(150, 30, 30);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(255, 255, 255);

    points.forEach(({ poi, pointNumber }) => {
        const x = toMapX(poi.lon);
        const mapY = toMapY(poi.lat);
        
        // Cercle pour le point
        pdf.circle(x, mapY, 3, "FD");
        
        // Numéro du point
        pdf.text(pointNumber.toString(), x - 1.5, mapY + 1);
    });

    pdf.setTextColor(0, 0, 0);
    pdf.setFont("helvetica", "normal");

    return y + mapHeight + 10;
}

// Dessiner la liste chronologique des équipements pour chaque point
function drawPointsList(pdf: jsPDF, groupedPoints: Array<{ poi: TeamAction['equipment']['poi']; actions: TeamAction[] }>, startY: number): number {
    let y = startY;
    const startX = PAGE_MARGIN;

    ({ y } = ensureSpace(pdf, y, 16));
    pdf.setFontSize(12);
    pdf.setFont("helvetica", "bold");
    pdf.text("Liste chronologique des interventions", startX, y);
    y += 10;

    groupedPoints.forEach((point, index) => {
        const pointNumber = index + 1;
        
        ({ y } = ensureSpace(pdf, y, 20));
        
        // En-tête du point
        pdf.setFontSize(11);
        pdf.setFont("helvetica", "bold");
        pdf.setFillColor(230, 230, 230);
        pdf.rect(startX, y, PAGE_WIDTH - 2 * PAGE_MARGIN, 8, "F");
        pdf.setTextColor(0, 0, 0);
        pdf.text(`Point ${pointNumber}: ${point.poi.name}`, startX + 2, y + 5.5);
        y += 10;

        // Adresse
        pdf.setFontSize(9);
        pdf.setFont("helvetica", "italic");
        pdf.setTextColor(80, 80, 80);
        const address = point.poi.address || "Adresse non renseignee";
        pdf.text(address, startX + 2, y + 3);
        y += 8;

        // Liste des actions pour ce point
        pdf.setFont("helvetica", "normal");
        pdf.setTextColor(0, 0, 0);
        
        point.actions.forEach((action, actionIndex) => {
            ({ y } = ensureSpace(pdf, y, 12));
            
            const actionLabel = action.type === "INSTALL" ? "Pose" : "Depose";
            const equipmentName = action.equipment.type.name;
            const quantity = action.equipment.elements;
            const size = action.equipment.elementLength ? ` (${action.equipment.elementLength}m)` : "";
            const dateStr = formatDate(action.at);
            
            const bullet = actionIndex + 1;
            pdf.text(`   ${bullet}. ${actionLabel}: ${equipmentName}${size} x${quantity}`, startX + 4, y + 3);
            y += 5;
            pdf.setFontSize(8);
            pdf.setTextColor(100, 100, 100);
            pdf.text(`      ${dateStr}`, startX + 4, y + 2);
            pdf.setFontSize(9);
            pdf.setTextColor(0, 0, 0);
            y += 6;
        });

        y += 4;
    });

    return y;
}

export async function generatePlanningPDF({
    event,
    teamPlanning,
}: GeneratePlanningPDFOptions) {
    const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
    });

    const eventName = event.title || "Evenement";
    const teamName = teamPlanning.teamName || `Equipe ${teamPlanning.teamId}`;
    
    let yPosition = addPDFHeader(pdf, {
        eventName: `${eventName} - ${teamName}`,
        startDate: event.startDate,
        endDate: event.endDate,
        pageWidth: PAGE_WIDTH,
        margin: PAGE_MARGIN,
    });

    // Grouper les actions par POI
    const groupedPoints = groupActionsByPOI(teamPlanning.actions);

    if (groupedPoints.length === 0) {
        yPosition += 10;
        pdf.setFontSize(11);
        pdf.text("Aucune intervention planifiee pour cette equipe", PAGE_MARGIN, yPosition);
    } else {
        // Dessiner le plan avec les points numérotés
        const pointsWithNumbers = groupedPoints.map((point, index) => ({
            poi: point.poi,
            pointNumber: index + 1
        }));
        
        yPosition = drawSimpleMap(pdf, pointsWithNumbers, yPosition + 5);

        // Dessiner la liste chronologique
        yPosition = drawPointsList(pdf, groupedPoints, yPosition + 5);
    }

    const totalPages =
        typeof pdf.getNumberOfPages === "function"
            ? pdf.getNumberOfPages()
            : (pdf as any).internal?.getNumberOfPages?.() ||
            ((pdf as any).internal?.pages?.length || 1) - 1;

    for (let page = 1; page <= totalPages; page += 1) {
        pdf.setPage(page);
        addPageNumber(pdf, page, {
            pageWidth: PAGE_WIDTH,
            pageHeight: PAGE_HEIGHT,
            margin: PAGE_MARGIN,
        });
    }

    const fileName = `planning_${sanitizeFileName(teamName)}_${sanitizeFileName(eventName)}_${new Date()
        .toISOString()
        .split("T")[0]}.pdf`;
    pdf.save(fileName);
}

