import { useLoaderData, useSearchParams } from "react-router";
import * as XLSX from 'xlsx-js-style';
import type { POI } from '../map/types';

interface ExportButtonProps {
    className?: string;
}

export function ExportButton({ className = "" }: ExportButtonProps) {
    const { pois, events } = useLoaderData() as { pois: POI[], events: any[] };
    const [searchParams] = useSearchParams();
    const selectedEventId = searchParams.get("eventId") ? Number(searchParams.get("eventId")) : null;
    
    // Récupérer l'événement sélectionné et filtrer les POIs
    const selectedEvent = selectedEventId ? events.find((p: any) => p.id === selectedEventId) : null;
    const filteredPois = selectedEventId 
        ? pois.filter((poi: POI) => {
            return selectedEvent?.geometries?.some((geom: any) => 
                geom.points?.some((p: any) => p.id === poi.id)
            );
        })
        : pois;

    const exportToExcel = async () => {
        try {

            // Préparer les données pour Excel
            const data: any[][] = [];

            // En-têtes
            data.push(['Point d\'intérêt', 'Adresse', 'Commentaire', 'Type d\'équipement', 'Éléments', 'Longueur/élément (m)']);

            // Données
            filteredPois.forEach((poi: any) => {
                if (poi.equipments && poi.equipments.length > 0) {
                    poi.equipments.forEach((eq: any) => {
                        const typeName = eq.type?.name || 'N/A';
                        const elements = eq.elements || 0;
                        const elementLength = eq.elementLength || '';

                        data.push([
                            poi.name || 'N/A',
                            poi.address || 'N/A',
                            poi.comment || '',
                            typeName,
                            elements,
                            elementLength
                        ]);
                    });
                } else {
                    data.push([
                        poi.name || 'N/A',
                        poi.address || 'N/A',
                        poi.comment || '',
                        '',
                        '',
                        ''
                    ]);
                }
            });

            // Créer un workbook et une feuille
            const ws = XLSX.utils.aoa_to_sheet(data);

            const dataRowCount = data.length;

            // Ajouter une ligne de total avec formule SOUS.TOTAL
            const totalRow = dataRowCount + 1;
            ws[`A${totalRow}`] = { v: '', t: 's' };
            ws[`B${totalRow}`] = { v: '', t: 's' };
            ws[`C${totalRow}`] = { v: '', t: 's' };
            ws[`D${totalRow}`] = { v: 'TOTAL', t: 's' };
            ws[`E${totalRow}`] = { f: `SUBTOTAL(9,E2:E${dataRowCount})`, t: 'n' };

            // Mettre à jour le range de la feuille
            ws['!ref'] = `A1:E${totalRow}`;

            // Définir les largeurs de colonnes
            ws['!cols'] = [
                { wch: 35 }, // Point d'intérêt
                { wch: 45 }, // Adresse
                { wch: 40 }, // Commentaire
                { wch: 30 }, // Type d'équipement
                { wch: 12 }  // Quantité
            ];

            // Activer le filtre automatique (icônes de filtre dans l'en-tête)
            ws['!autofilter'] = { ref: `A1:E${dataRowCount}` };

            // Couleurs de la charte graphique: #C997EA (violet principal), #8A33A6 (violet foncé)
            // Style pour l'en-tête (ligne 1) - Violet de la charte
            const headerStyle = {
                font: { bold: true, sz: 12, color: { rgb: "FFFFFF" } },
                fill: { fgColor: { rgb: "8A33A6" } }, // Violet foncé de la charte
                alignment: { horizontal: "center", vertical: "center" },
                border: {
                    top: { style: "thin", color: { rgb: "8A33A6" } },
                    bottom: { style: "medium", color: { rgb: "8A33A6" } },
                    left: { style: "thin", color: { rgb: "8A33A6" } },
                    right: { style: "thin", color: { rgb: "8A33A6" } }
                }
            };

            // Appliquer le style d'en-tête
            ['A1', 'B1', 'C1', 'D1', 'E1'].forEach(cell => {
                if (!ws[cell]) ws[cell] = {};
                ws[cell].s = headerStyle;
            });

            // Style pour les lignes paires (alternance)
            const evenRowStyle = {
                fill: { fgColor: { rgb: "F3E5F5" } }, // Violet très clair
                alignment: { vertical: "center", wrapText: true },
                border: {
                    top: { style: "thin", color: { rgb: "E0E0E0" } },
                    bottom: { style: "thin", color: { rgb: "E0E0E0" } },
                    left: { style: "thin", color: { rgb: "E0E0E0" } },
                    right: { style: "thin", color: { rgb: "E0E0E0" } }
                }
            };

            // Style pour les lignes impaires
            const oddRowStyle = {
                fill: { fgColor: { rgb: "FFFFFF" } },
                alignment: { vertical: "center", wrapText: true },
                border: {
                    top: { style: "thin", color: { rgb: "E0E0E0" } },
                    bottom: { style: "thin", color: { rgb: "E0E0E0" } },
                    left: { style: "thin", color: { rgb: "E0E0E0" } },
                    right: { style: "thin", color: { rgb: "E0E0E0" } }
                }
            };

            // Appliquer les styles alternés aux données
            for (let row = 2; row <= dataRowCount; row++) {
                const isEven = row % 2 === 0;
                const rowStyle = isEven ? evenRowStyle : oddRowStyle;

                ['A', 'B', 'C', 'D', 'E'].forEach(col => {
                    const cell = `${col}${row}`;
                    if (!ws[cell]) ws[cell] = { v: '', t: 's' };
                    ws[cell].s = rowStyle;
                });
            }

            // Style pour la ligne de total - Violet clair de la charte
            const totalStyle = {
                font: { bold: true, sz: 13, color: { rgb: "FFFFFF" } },
                fill: { fgColor: { rgb: "C997EA" } }, // Violet principal de la charte
                alignment: { horizontal: "right", vertical: "center" },
                border: {
                    top: { style: "medium", color: { rgb: "8A33A6" } },
                    bottom: { style: "medium", color: { rgb: "8A33A6" } },
                    left: { style: "thin", color: { rgb: "8A33A6" } },
                    right: { style: "thin", color: { rgb: "8A33A6" } }
                }
            };

            // Appliquer le style total à toutes les cellules de la ligne
            ['A', 'B', 'C'].forEach(col => {
                const cell = `${col}${totalRow}`;
                if (!ws[cell]) ws[cell] = { v: '', t: 's' };
                ws[cell].s = totalStyle;
            });

            ws[`D${totalRow}`].s = totalStyle;
            ws[`E${totalRow}`].s = { ...totalStyle, alignment: { horizontal: "center", vertical: "center" } };

            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Équipements');

            // Options d'écriture pour forcer l'activation des filtres
            const writeOptions = {
                bookType: 'xlsx' as const,
                bookSST: false,
                type: 'binary' as const,
                cellStyles: true
            };

            // Télécharger le fichier
            const fileName = selectedEvent 
                ? `${selectedEvent.title}_${new Date().toISOString().split('T')[0]}.xlsx`
                : `points_interet_${new Date().toISOString().split('T')[0]}.xlsx`;
            XLSX.writeFile(wb, fileName, writeOptions);
        } catch (error) {
            console.error('Erreur lors de l\'export:', error);
            alert('Erreur lors de l\'export des données');
        }
    };

    return (
        <button
            onClick={exportToExcel}
            style={{
                position: "absolute",
                bottom: "80px",
                right: "20px",
                zIndex: 2000,
                padding: "12px 20px",
                background: "#C997EA",
                color: "#2d3748",
                border: "none",
                borderRadius: "8px",
                boxShadow: "0 4px 8px rgba(0,0,0,0.3)",
                cursor: "pointer",
                fontSize: "14px",
                fontWeight: "bold",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                transition: "all 0.2s ease"
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.background = "#B87BD9";
                e.currentTarget.style.transform = "scale(1.05)";
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.background = "#C997EA";
                e.currentTarget.style.transform = "scale(1)";
            }}
        >
            <span style={{ fontSize: "18px" }}>📊</span>
            Exporter en Excel
        </button>
    );
}
