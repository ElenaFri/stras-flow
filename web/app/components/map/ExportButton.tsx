import { API_BASE_URL } from "./constants";
import * as XLSX from 'xlsx';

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

            // Données
            pois.forEach((poi: any) => {
                if (poi.equipments && poi.equipments.length > 0) {
                    poi.equipments.forEach((eq: any) => {
                        const typeName = eq.type?.name || 'N/A';
                        const quantity = eq.quantity || 0;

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
                { wch: 30 }, // Point d'intérêt
                { wch: 40 }, // Adresse
                { wch: 30 }, // Commentaire
                { wch: 25 }, // Type d'équipement
                { wch: 10 }  // Quantité
            ];

            // Convertir en tableau Excel avec filtre automatique
            ws['!autofilter'] = { ref: `A1:E${dataRowCount}` };

            // Formater la ligne de total en gras
            const totalRowIndex = dataRowCount + 1;
            const totalCell = `E${totalRowIndex}`;
            if (!ws[totalCell]) ws[totalCell] = {};
            ws[totalCell].s = {
                font: { bold: true },
                fill: { fgColor: { rgb: "FFFF00" } }
            };
            ws[`D${totalRowIndex}`] = { v: 'TOTAL', t: 's', s: { font: { bold: true } } };

            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Points d\'intérêt');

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
