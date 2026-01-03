import { jsPDF } from "jspdf";
import { addPDFHeader, addPageNumber } from "./utils/pdfLayout";
import type { Event, PointOfInterest } from "~/types/calendar";

interface GeneratePlanningPDFOptions {
    event: Event;
    installPoints: PointOfInterest[];
    removePoints: PointOfInterest[];
}

type SectionDateKey = "expectedInstall" | "expectedRemove";

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const PAGE_MARGIN = 12;
const COL_WIDTHS = [10, 50, 50, 30, 36, 10];

const sanitizeFileName = (value: string) =>
    value.replace(/[^a-z0-9]/gi, "_").toLowerCase();

const formatDate = (value?: string) => {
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

const formatAddress = (point: PointOfInterest) => {
    const parts = [point.address].filter(Boolean);
    return parts.length ? parts.join(", ") : "Adresse non renseignee";
};

const summarizeEquipments = (point: PointOfInterest) => {
    if (!point.equipments || point.equipments.length === 0) return "-";
    return point.equipments
        .map((eq) => {
            const label = eq.type?.name || `Type #${eq.type.id}`;
            const size = eq.elementLength ? ` (${eq.elementLength}m)` : "";
            return `${label}${size} x${eq.elements}`;
        })
        .join(" | ");
};

const countEquipments = (point: PointOfInterest) =>
    point.equipments?.reduce((acc, eq) => acc + (eq.elements || 0), 0) || 0;

function addTableHeader(pdf: jsPDF, y: number, startX: number): number {
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(0.3);
    pdf.setFillColor(240, 240, 240);
    pdf.rect(startX, y, PAGE_WIDTH - 2 * PAGE_MARGIN, 8, "FD");
    pdf.setFontSize(9);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(0, 0, 0);

    const [c0, c1, c2, c3, c4] = COL_WIDTHS;
    pdf.text("#", startX + 2, y + 5);
    pdf.text("Lieu", startX + c0 + 2, y + 5);
    pdf.text("Adresse", startX + c0 + c1 + 2, y + 5);
    pdf.text("Date", startX + c0 + c1 + c2 + 2, y + 5);
    pdf.text("Equipements", startX + c0 + c1 + c2 + c3 + 2, y + 5);
    pdf.text("Qte", startX + c0 + c1 + c2 + c3 + c4 + 2, y + 5);

    pdf.setFont("helvetica", "normal");
    return y + 10;
}

function ensureSpace(
    pdf: jsPDF,
    currentY: number,
    needed: number,
): { y: number; newPage: boolean } {
    if (currentY + needed <= PAGE_HEIGHT - PAGE_MARGIN) {
        return { y: currentY, newPage: false };
    }
    pdf.addPage();
    return { y: PAGE_MARGIN, newPage: true };
}

function drawPlanningSection(
    pdf: jsPDF,
    title: string,
    points: PointOfInterest[],
    dateKey: SectionDateKey,
    startY: number,
): number {
    let y = startY;
    const startX = PAGE_MARGIN;

    ({ y } = ensureSpace(pdf, y, 16));
    pdf.setFontSize(13);
    pdf.setTextColor(0, 0, 0);
    pdf.text(title, startX, y);
    y += 8;

    y = addTableHeader(pdf, y, startX);

    if (points.length === 0) {
        ({ y } = ensureSpace(pdf, y, 12));
        pdf.setFontSize(10);
        pdf.text("Aucun point dans cette section", startX, y + 4);
        return y + 12;
    }

    points.forEach((point, index) => {
        const nameLines = pdf.splitTextToSize(point.name || "Point", COL_WIDTHS[1] - 4);
        const addressLines = pdf.splitTextToSize(
            formatAddress(point),
            COL_WIDTHS[2] - 4,
        );
        const dateLines = pdf.splitTextToSize(
            formatDate(point[dateKey] as string | undefined),
            COL_WIDTHS[3] - 4,
        );
        const equipmentLines = pdf.splitTextToSize(
            summarizeEquipments(point),
            COL_WIDTHS[4] - 4,
        );

        const maxLines = Math.max(
            nameLines.length,
            addressLines.length,
            dateLines.length,
            equipmentLines.length,
        );
        const lineHeight = 4.2;
        const rowHeight = Math.max(14, maxLines * lineHeight + 4);

        const { y: adjustedY, newPage } = ensureSpace(pdf, y, rowHeight + 4);
        y = adjustedY;
        if (newPage) {
            pdf.setFontSize(12);
            pdf.text(`${title} (suite)`, startX, y);
            y += 6;
            y = addTableHeader(pdf, y, startX);
        }

        const rowTop = y;
        const textY = rowTop + 6;
        pdf.rect(startX, rowTop, PAGE_WIDTH - 2 * PAGE_MARGIN, rowHeight, "S");

        let cursorX = startX + 2;
        pdf.setFontSize(9);
        pdf.text((index + 1).toString(), cursorX, textY);

        cursorX += COL_WIDTHS[0];
        pdf.text(nameLines, cursorX, textY);

        cursorX += COL_WIDTHS[1];
        pdf.text(addressLines, cursorX, textY);

        cursorX += COL_WIDTHS[2];
        pdf.text(dateLines, cursorX, textY);

        cursorX += COL_WIDTHS[3];
        pdf.text(equipmentLines, cursorX, textY);

        cursorX += COL_WIDTHS[4];
        pdf.text(countEquipments(point).toString(), cursorX, textY);

        y = rowTop + rowHeight + 2;
    });

    return y + 2;
}

export async function generatePlanningPDF({
    event,
    installPoints,
    removePoints,
}: GeneratePlanningPDFOptions) {
    const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
    });

    const eventName = event.title || "Evenement";
    let yPosition = addPDFHeader(pdf, {
        eventName,
        startDate: event.startDate,
        endDate: event.endDate,
        pageWidth: PAGE_WIDTH,
        margin: PAGE_MARGIN,
    });

    yPosition = drawPlanningSection(
        pdf,
        "Poses prevues",
        installPoints,
        "expectedInstall",
        yPosition,
    );

    yPosition = drawPlanningSection(
        pdf,
        "Deposes prevues",
        removePoints,
        "expectedRemove",
        yPosition + 6,
    );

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

    const fileName = `planning_${sanitizeFileName(eventName)}_${new Date()
        .toISOString()
        .split("T")[0]}.pdf`;
    pdf.save(fileName);
}
