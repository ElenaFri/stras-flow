import { jsPDF } from "jspdf";
import { addPDFHeader, addPageNumber } from "./utils/pdfLayout";
import { captureTeamMap, restoreMapDisplay } from "./utils/teamMapCapture";
import {
  groupActionsByPOI,
  addTeamMapImage,
  drawChronologicalList,
} from "./utils/teamPdfSections";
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
    mapInstance?: any;
}

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const PAGE_MARGIN = 12;

const sanitizeFileName = (value: string) =>
    value.replace(/[^a-z0-9]/gi, "_").toLowerCase();

export async function generatePlanningPDF({
    event,
    teamPlanning,
    mapInstance,
}: GeneratePlanningPDFOptions) {
    const eventName = event.title || "Evenement";
    const teamName = teamPlanning.teamName || `Equipe ${teamPlanning.teamId}`;

    // Grouper les actions par POI
    const groupedPoints = groupActionsByPOI(teamPlanning.actions);

    let mapImageUrl: string | null = null;

    // Capturer la carte si on a des points et une instance de carte
    if (groupedPoints.length > 0 && mapInstance) {
        try {
            const pois = groupedPoints.map((point) => ({
                id: point.poi.id,
                lat: point.poi.lat,
                lon: point.poi.lon,
            }));
            mapImageUrl = await captureTeamMap(pois, mapInstance);
        } catch (error) {
            console.error("Erreur lors de la capture de carte:", error);
            // Continuer sans carte en cas d'erreur
        }
    }

    // Créer le PDF
    const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
    });

    let yPosition = addPDFHeader(pdf, {
        eventName: `${eventName} - ${teamName}`,
        startDate: event.startDate,
        endDate: event.endDate,
        pageWidth: PAGE_WIDTH,
        margin: PAGE_MARGIN,
    });

    if (groupedPoints.length === 0) {
        yPosition += 10;
        pdf.setFontSize(11);
        pdf.text("Aucune intervention planifiee pour cette equipe", PAGE_MARGIN, yPosition);
    } else {
        // Ajouter la carte capturée si disponible
        if (mapImageUrl) {
            yPosition = addTeamMapImage(pdf, mapImageUrl, yPosition + 5);
        }

        // Dessiner la liste chronologique
        yPosition = drawChronologicalList(pdf, groupedPoints, yPosition + 5);
    }

    // Restaurer l'affichage de la carte
    if (mapImageUrl) {
        restoreMapDisplay();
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

