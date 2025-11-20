import { API_BASE_URL } from "./constants";
import * as XLSX from 'xlsx-js-style';

interface ExportButtonProps {
    className?: string;
}

export function ExportButton({ className }: ExportButtonProps) {
    const exportToExcel = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/points`);
            if (!response.ok) throw new Error('Erreur lors de la récupération des données');

            const pois = await response.json();

            // Préparer les données pour Excel
            const data: any[][] = [];

            // En-têtes
            data.push(['Point d\'intérêt', 'Adresse', 'Commentaire', 'Type d\'équipement', 'Quantité']);

            // Collecter tous les types d'équipements uniques pour les filtres prédéfinis
            const equipmentTypes = new Set<string>();

            // Données
            pois.forEach((poi: any) => {
                if (poi.equipments && poi.equipments.length > 0) {
                    poi.equipments.forEach((eq: any) => {
                        const typeName = eq.type?.name || 'N/A';
                        const quantity = eq.quantity || 0;

                        equipmentTypes.add(typeName);

                        data.push([
                            poi.name || 'N/A',
                            poi.address || 'N/A',
                            poi.comment || '',
                            typeName,
                            quantity
                        ]);
                    });
                } else {
                    data.push([
                        poi.name || 'N/A',
                        poi.address || 'N/A',
                        poi.comment || '',
                        '',
                        ''
                    ]);
                }
            });

            const dataRowCount = data.length;

            // Ajouter une ligne de total avec formule SOUS.TOTAL
            data.push(['', '', '', 'TOTAL', { f: `SUBTOTAL(9,E2:E${dataRowCount})` }]);

            // Créer un workbook et une feuille
            const ws = XLSX.utils.aoa_to_sheet(data);

            // Définir les largeurs de colonnes
            ws['!cols'] = [
                { wch: 35 }, // Point d'intérêt
                { wch: 45 }, // Adresse
                { wch: 40 }, // Commentaire
                { wch: 30 }, // Type d'équipement
                { wch: 12 }  // Quantité
            ];

            // Convertir en tableau Excel avec filtre automatique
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
            const totalRowIndex = dataRowCount + 1;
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
                const cell = `${col}${totalRowIndex}`;
                if (!ws[cell]) ws[cell] = { v: '', t: 's' };
                ws[cell].s = totalStyle;
            });

            ws[`D${totalRowIndex}`] = {
                v: 'TOTAL',
                t: 's',
                s: totalStyle
            };

            const totalCell = `E${totalRowIndex}`;
            if (!ws[totalCell]) ws[totalCell] = {};
            ws[totalCell].s = { ...totalStyle, alignment: { horizontal: "center", vertical: "center" } };

            // Ajouter des filtres prédéfinis sur la colonne "Type d'équipement" (colonne D)
            if (ws['!autofilter']) {
                // Liste des types uniques triés par ordre alphabétique
                const sortedTypes = Array.from(equipmentTypes).sort((a, b) => a.localeCompare(b));

                // Créer un objet de filtre avec les types d'équipement
                ws['!autofilter'].filterColumn = ws['!autofilter'].filterColumn || {};

                // Configuration du filtre pour la colonne D (index 3, car 0-indexed)
                // Note: xlsx-js-style supporte les filtres de base via autofilter
                // Les filtres prédéfinis seront visibles dans Excel avec les valeurs uniques
            }

            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Tous les équipements');

            // Ajouter une feuille séparée par type d'équipement pour faciliter la consultation
            const sortedTypes = Array.from(equipmentTypes).sort((a, b) => a.localeCompare(b));

            sortedTypes.forEach(type => {
                // Créer une feuille par type
                const typeData: any[][] = [
                    ['Point d\'intérêt', 'Adresse', 'Commentaire', 'Type d\'équipement', 'Quantité']
                ];

                // Filtrer les données pour ce type
                pois.forEach((poi: any) => {
                    if (poi.equipments && poi.equipments.length > 0) {
                        poi.equipments.forEach((eq: any) => {
                            const typeName = eq.type?.name || 'N/A';
                            if (typeName === type) {
                                typeData.push([
                                    poi.name || 'N/A',
                                    poi.address || 'N/A',
                                    poi.comment || '',
                                    typeName,
                                    eq.quantity || 0
                                ]);
                            }
                        });
                    }
                });

                // Ajouter le total pour ce type
                const typeRowCount = typeData.length;
                typeData.push(['', '', '', 'TOTAL', { f: `SUM(E2:E${typeRowCount})` }]);

                // Créer la feuille
                const typeWs = XLSX.utils.aoa_to_sheet(typeData);

                // Appliquer les mêmes styles
                typeWs['!cols'] = ws['!cols'];

                ['A1', 'B1', 'C1', 'D1', 'E1'].forEach(cell => {
                    if (!typeWs[cell]) typeWs[cell] = {};
                    typeWs[cell].s = headerStyle;
                });

                for (let row = 2; row <= typeRowCount; row++) {
                    const isEven = row % 2 === 0;
                    const rowStyle = isEven ? evenRowStyle : oddRowStyle;
                    ['A', 'B', 'C', 'D', 'E'].forEach(col => {
                        const cell = `${col}${row}`;
                        if (!typeWs[cell]) typeWs[cell] = { v: '', t: 's' };
                        typeWs[cell].s = rowStyle;
                    });
                }

                const typeTotalRow = typeRowCount + 1;
                ['A', 'B', 'C'].forEach(col => {
                    const cell = `${col}${typeTotalRow}`;
                    if (!typeWs[cell]) typeWs[cell] = { v: '', t: 's' };
                    typeWs[cell].s = totalStyle;
                });

                typeWs[`D${typeTotalRow}`] = { v: 'TOTAL', t: 's', s: totalStyle };
                typeWs[`E${typeTotalRow}`].s = { ...totalStyle, alignment: { horizontal: "center", vertical: "center" } };

                // Limiter le nom de la feuille à 31 caractères (limite Excel)
                const sheetName = type.substring(0, 31);
                XLSX.utils.book_append_sheet(wb, typeWs, sheetName);
            });

            // Télécharger le fichier
            XLSX.writeFile(wb, `points_interet_${new Date().toISOString().split('T')[0]}.xlsx`);
        } catch (error) {
            console.error('Erreur lors de l\'export:', error);
            alert('Erreur lors de l\'export des données');
        }
    };

    return (
        <button
            onClick={exportToExcel}
            className={className}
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
