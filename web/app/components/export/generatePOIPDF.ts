import { jsPDF } from 'jspdf';
import { domToPng } from 'modern-screenshot';
import type { POI } from '../map/types';

interface GeneratePDFOptions {
    pois: POI[];
    selectedEvent: string;
    mapInstance: any;
    startDate?: string;
    endDate?: string;
}

export async function generatePOIPDF({ pois, selectedEvent, mapInstance, startDate, endDate }: GeneratePDFOptions) {
    // Masquer les équipements et ajouter les numéros aux POI
    const equipmentMarkers = document.querySelectorAll('.equipment-marker');
    equipmentMarkers.forEach(marker => {
        (marker as HTMLElement).style.display = 'none';
    });
    
    // Masquer les noms de rues (labels SVG text)
    const streetLabels = document.querySelectorAll('svg text');
    streetLabels.forEach(label => {
        (label as SVGElement).style.display = 'none';
    });
    
    // Créer un Set des IDs de POIs à afficher
    const poiIdsToShow = new Set(pois.map(poi => poi.id));
    
    const poiMarkers = document.querySelectorAll('.poi-marker');
    let visiblePoiIndex = 0;
    poiMarkers.forEach((marker) => {
        const poiDiv = marker.querySelector('div[data-poi-id]') as HTMLElement;
        if (!poiDiv) return;
        
        // Récupérer l'ID du POI depuis l'attribut data-poi-id
        const poiId = poiDiv.getAttribute('data-poi-id');
        const markerElement = marker as HTMLElement;
        
        if (poiId && poiIdsToShow.has(Number(poiId))) {
            // Ce POI doit être affiché - ajouter le numéro
            visiblePoiIndex++;
            poiDiv.textContent = visiblePoiIndex.toString();
            poiDiv.style.display = 'flex';
            poiDiv.style.alignItems = 'center';
            poiDiv.style.justifyContent = 'center';
            poiDiv.style.fontWeight = 'bold';
            poiDiv.style.fontSize = '14px';
            poiDiv.style.color = '#2E2E2E';
        } else {
            // Ce POI ne fait pas partie de la sélection - le masquer
            markerElement.style.display = 'none';
        }
    });

    // Attendre le rendu
    await new Promise(resolve => setTimeout(resolve, 50));

    // Capture d'écran de la carte
    const mapContainer = document.querySelector('.leaflet-container') as HTMLElement;
    if (!mapContainer) {
        throw new Error('Carte non trouvée');
    }

    const dataUrl = await domToPng(mapContainer, {
        backgroundColor: '#ffffff',
        scale: 0.75,
        quality: 0.65
    });

    // Créer le PDF en mode paysage (A4)
    const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
    });

    const pageWidth = 297;
    const pageHeight = 210;
    const margin = 15;
    let yPosition = margin;

    // Titre de la manifestation
    pdf.setFontSize(20);
    pdf.setTextColor(0, 0, 0);
    pdf.text(selectedEvent, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 8;

    // Dates de l'événement (sous-titre)
    if (startDate || endDate) {
        pdf.setFontSize(12);
        pdf.setTextColor(80, 80, 80);
        const formatDate = (dateStr: string) => {
            const date = new Date(dateStr);
            return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        };
        let dateText = '';
        if (startDate && endDate) {
            dateText = `Du ${formatDate(startDate)} au ${formatDate(endDate)}`;
        } else if (startDate) {
            dateText = `À partir du ${formatDate(startDate)}`;
        } else if (endDate) {
            dateText = `Jusqu'au ${formatDate(endDate)}`;
        }
        pdf.text(dateText, pageWidth / 2, yPosition, { align: 'center' });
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
    const date = new Date().toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    pdf.text(`Document généré le ${date}`, margin, yPosition);
    yPosition += 10;

    // Dimensions de la zone carte dans le PDF
    const mapHeight = 130;
    const mapWidth = pageWidth - 2 * margin;

    // Ajouter la capture de carte
    pdf.addImage(dataUrl, 'PNG', margin, yPosition, mapWidth, mapHeight);
    yPosition += mapHeight + 5;

    // Ajouter numéro de page sur la première page
    pdf.setFontSize(9);
    pdf.setTextColor(120, 120, 120);
    pdf.text('Page 1', pageWidth - margin - 15, pageHeight - 10);

    // Nouvelle page pour le tableau
    pdf.addPage();
    yPosition = margin;

    // Tableau des POIs
    pdf.setFontSize(14);
    pdf.setTextColor(0, 0, 0);
    pdf.text('Points d\'intérêt', margin, yPosition);
    yPosition += 15;

    // Colonnes du tableau
    const colWidths = [10, 30, 40, 70, 12, 50, 13];
    const startX = margin;

    // Fonction pour dessiner l'en-tête du tableau
    const drawTableHeader = (y: number) => {
        pdf.setDrawColor(0, 0, 0);
        pdf.setLineWidth(0.3);
        pdf.setFillColor(240, 240, 240);
        pdf.rect(startX, y - 6, pageWidth - 2 * margin, 8, 'FD');
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(0, 0, 0);
        pdf.text('N°', startX + 2, y);
        pdf.text('Nom POI', startX + colWidths[0] + 2, y);
        pdf.text('Adresse', startX + colWidths[0] + colWidths[1] + 2, y);
        pdf.text('Commentaire', startX + colWidths[0] + colWidths[1] + colWidths[2] + 2, y);
        pdf.text('Photos', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 2, y);
        pdf.text('Équipements', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + 2, y);
        pdf.text('Qté', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + colWidths[5] + 2, y);
        pdf.setFont('helvetica', 'normal');
        return y + 8;
    };

    // En-tête du tableau
    yPosition = drawTableHeader(yPosition);

    let grandTotal = 0;
    pois.forEach((poi, index) => {
        // Vérifier si on a assez d'espace
        const estimatedHeight = Math.max(15, (poi.equipments?.length || 0) * 6 + 12);
        if (yPosition + estimatedHeight > pageHeight - 20) {
            // Ajouter numéro de page avant de changer
            const currentPage = pdf.internal.pages.length - 1;
            pdf.setFontSize(9);
            pdf.setTextColor(120, 120, 120);
            pdf.text(`Page ${currentPage}`, pageWidth - margin - 15, pageHeight - 10);

            pdf.addPage();
            yPosition = margin;

            // Redessiner l'en-tête du tableau sur la nouvelle page
            yPosition = drawTableHeader(yPosition);
        }

        const rowStartY = yPosition;

        // N°
        pdf.setFontSize(9);
        pdf.setTextColor(0, 0, 0);
        pdf.text((index + 1).toString(), startX + 2, yPosition);

        // Nom du POI
        const poiNameLines = pdf.splitTextToSize(poi.name, colWidths[1] - 4);
        pdf.text(poiNameLines, startX + colWidths[0] + 2, yPosition);

        // Adresse complète
        let fullAddress = poi.address || '';
        if (poi.zipCode || poi.city) {
            const locationParts = [poi.zipCode, poi.city].filter(Boolean).join(' ');
            fullAddress = fullAddress ? `${fullAddress}, ${locationParts}` : locationParts;
        }
        fullAddress = fullAddress || '-';
        const addressLines = pdf.splitTextToSize(fullAddress, colWidths[2] - 4);
        pdf.text(addressLines, startX + colWidths[0] + colWidths[1] + 2, yPosition);

        // Commentaire
        const comment = poi.comment || '-';
        const commentLines = pdf.splitTextToSize(comment, colWidths[3] - 4);
        pdf.text(commentLines, startX + colWidths[0] + colWidths[1] + colWidths[2] + 2, yPosition);

        // Nombre de photos
        const photoCount = (poi.photos && poi.photos.length) || 0;
        pdf.text(photoCount.toString(), startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 2, yPosition);

        // Calculer la hauteur nécessaire pour les champs multi-lignes
        const nameHeight = poiNameLines.length * 4.5;
        const addressHeight = addressLines.length * 4.5;
        const commentHeight = commentLines.length * 4.5;
        const textMaxHeight = Math.max(nameHeight, addressHeight, commentHeight);

        // Équipements et Quantités
        let eqY = yPosition;
        let poiTotal = 0;
        if (poi.equipments && poi.equipments.length > 0) {
            poi.equipments.forEach(eq => {
                const typeName = eq.type?.name || `Type #${eq.typeId}`;
                pdf.setFontSize(8);

                // Équipement
                const eqLines = pdf.splitTextToSize(typeName, colWidths[5] - 4);
                pdf.text(eqLines, startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + 2, eqY);

                // Éléments (au lieu de Quantité)
                pdf.text(eq.elements.toString(), startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + colWidths[5] + 2, eqY);

                eqY += Math.max(5, eqLines.length * 4.5);
                poiTotal += eq.elements;
            });
        } else {
            pdf.setFontSize(8);
            pdf.text('-', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + 2, yPosition);
            pdf.text('-', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + colWidths[5] + 2, yPosition);
        }

        grandTotal += poiTotal;

        // Calculer la hauteur de la ligne
        const equipmentHeight = eqY - rowStartY;
        const rowHeight = Math.max(equipmentHeight + 4, textMaxHeight + 6, 10);

        // Dessiner le cadre de la ligne (S = Stroke only, pas de remplissage)
        pdf.rect(startX, rowStartY - 6, pageWidth - 2 * margin, rowHeight, 'S');

        yPosition = rowStartY + rowHeight;
    });

    // Total général
    if (yPosition > pageHeight - 20) {
        const currentPage = pdf.internal.pages.length - 1;
        pdf.setFontSize(9);
        pdf.setTextColor(120, 120, 120);
        pdf.text(`Page ${currentPage}`, pageWidth - margin - 15, pageHeight - 10);

        pdf.addPage();
        yPosition = margin;
    }
    yPosition += 2;
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(0.8);
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 6;
    pdf.setFontSize(14);
    pdf.setTextColor(0, 0, 0);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`TOTAL GÉNÉRAL: ${grandTotal} équipements`, margin, yPosition);
    pdf.setFont('helvetica', 'normal');

    // Numéroter la dernière page
    const lastPage = pdf.internal.pages.length - 1;
    pdf.setFontSize(9);
    pdf.setTextColor(120, 120, 120);
    pdf.text(`Page ${lastPage}`, pageWidth - margin - 15, pageHeight - 10);

    // Sauvegarder le PDF
    const fileName = `carte_${selectedEvent.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
    pdf.save(fileName);

    // Restaurer l'affichage des équipements
    equipmentMarkers.forEach(marker => {
        (marker as HTMLElement).style.display = '';
    });

    // Restaurer les noms de rues
    streetLabels.forEach(label => {
        (label as SVGElement).style.display = '';
    });

    // Restaurer les POI (retirer les numéros et réafficher tous les marqueurs)
    poiMarkers.forEach((marker) => {
        const markerElement = marker as HTMLElement;
        markerElement.style.display = '';
        
        const poiDiv = marker.querySelector('div') as HTMLElement;
        if (poiDiv) {
            poiDiv.textContent = '';
        }
    });
}
