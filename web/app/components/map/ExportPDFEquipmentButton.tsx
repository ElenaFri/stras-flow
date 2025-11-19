import React, { useState } from 'react';
import { API_BASE_URL } from "./constants";

interface EquipmentType {
    id: number;
    name: string;
}

interface Equipment {
    id: number;
    typeId: number;
    quantity: number;
    type?: EquipmentType;
}

interface POI {
    id: number;
    name: string;
    address: string;
    comment: string;
    equipments: Equipment[];
}

export function ExportPDFEquipmentButton() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [pois, setPois] = useState<POI[]>([]);
    const [equipmentTypes, setEquipmentTypes] = useState<EquipmentType[]>([]);
    const [selectedPoiIds, setSelectedPoiIds] = useState<number[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const openModal = async () => {
        setIsLoading(true);
        try {
            // Charger les types d'équipements et les POIs en parallèle
            const [typesResponse, poisResponse] = await Promise.all([
                fetch(`${API_BASE_URL}/types`),
                fetch(`${API_BASE_URL}/points`)
            ]);

            if (!typesResponse.ok || !poisResponse.ok) {
                throw new Error('Erreur lors de la récupération des données');
            }

            const types = await typesResponse.json();
            const poisData = await poisResponse.json();

            setEquipmentTypes(types);

            // Associer les types aux équipements
            const poisWithTypes = poisData.map((poi: POI) => ({
                ...poi,
                equipments: poi.equipments.map((eq: Equipment) => ({
                    ...eq,
                    type: types.find((t: EquipmentType) => t.id === eq.typeId)
                }))
            }));

            setPois(poisWithTypes);
            setIsModalOpen(true);
        } catch (error) {
            console.error('Erreur:', error);
            alert('Erreur lors du chargement des points d\'intérêt');
        } finally {
            setIsLoading(false);
        }
    };

    const generatePDF = async () => {
        if (selectedPoiIds.length === 0) {
            alert('Veuillez sélectionner au moins un point d\'intérêt');
            return;
        }

        try {
            const { jsPDF } = await import('jspdf');
            const selectedPois = pois.filter(poi => selectedPoiIds.includes(poi.id));

            if (selectedPois.length === 0) {
                alert('Points d\'intérêt introuvables');
                return;
            }

            // Créer le PDF en mode portrait (A4)
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });

            const pageWidth = 210;
            const margin = 20;
            let yPosition = 20;

            // Titre principal
            pdf.setFontSize(18);
            pdf.setTextColor(46, 46, 46);
            pdf.text('Liste des équipements', margin, yPosition);
            yPosition += 12;

            // En-tête du tableau unique
            pdf.setFontSize(12);
            pdf.setTextColor(46, 46, 46);
            pdf.setFont(undefined, 'bold');
            pdf.text('Point d\'intérêt', margin, yPosition);
            pdf.text('Type d\'équipement', margin + 70, yPosition);
            pdf.text('Qté', pageWidth - margin - 15, yPosition);
            yPosition += 7;

            // Ligne sous l'en-tête
            pdf.setDrawColor(138, 51, 166);
            pdf.setLineWidth(0.5);
            pdf.line(margin, yPosition, pageWidth - margin, yPosition);
            yPosition += 8;

            // Contenu du tableau
            pdf.setFont(undefined, 'normal');
            pdf.setFontSize(10);

            let rowIndex = 0;
            let grandTotal = 0;

            // Itérer sur chaque POI sélectionné
            selectedPois.forEach((selectedPoi, poiIndex) => {
                if (selectedPoi.equipments && selectedPoi.equipments.length > 0) {
                    selectedPoi.equipments.forEach((equipment, eqIndex) => {
                        // Nouvelle page si nécessaire
                        if (yPosition > 270) {
                            pdf.addPage();
                            yPosition = 20;

                            // Répéter l'en-tête sur la nouvelle page
                            pdf.setFontSize(12);
                            pdf.setFont(undefined, 'bold');
                            pdf.setTextColor(46, 46, 46);
                            pdf.text('Point d\'intérêt', margin, yPosition);
                            pdf.text('Type d\'équipement', margin + 70, yPosition);
                            pdf.text('Qté', pageWidth - margin - 15, yPosition);
                            yPosition += 7;
                            pdf.setDrawColor(138, 51, 166);
                            pdf.line(margin, yPosition, pageWidth - margin, yPosition);
                            yPosition += 8;
                            pdf.setFont(undefined, 'normal');
                            pdf.setFontSize(10);
                        }

                        // Alterner la couleur de fond
                        if (rowIndex % 2 === 0) {
                            pdf.setFillColor(248, 249, 250);
                            pdf.rect(margin - 2, yPosition - 5, pageWidth - 2 * margin + 4, 8, 'F');
                        }

                        pdf.setTextColor(46, 46, 46);

                        // Nom du POI (seulement pour la première ligne de ce POI)
                        if (eqIndex === 0) {
                            pdf.setTextColor(138, 51, 166);
                            const poiName = selectedPoi.name.length > 20 ? selectedPoi.name.substring(0, 20) + '...' : selectedPoi.name;
                            pdf.text(poiName, margin, yPosition);
                            pdf.setTextColor(46, 46, 46);
                        }

                        // Type d'équipement
                        const typeName = equipment.type?.name || `Type #${equipment.typeId}`;
                        const shortTypeName = typeName.length > 30 ? typeName.substring(0, 30) + '...' : typeName;
                        pdf.text(shortTypeName, margin + 70, yPosition);

                        // Quantité
                        pdf.text(equipment.quantity.toString(), pageWidth - margin - 15, yPosition);

                        grandTotal += equipment.quantity;
                        yPosition += 8;
                        rowIndex++;
                    });
                } else {
                    // POI sans équipement
                    if (yPosition > 270) {
                        pdf.addPage();
                        yPosition = 20;
                    }

                    if (rowIndex % 2 === 0) {
                        pdf.setFillColor(248, 249, 250);
                        pdf.rect(margin - 2, yPosition - 5, pageWidth - 2 * margin + 4, 8, 'F');
                    }

                    pdf.setTextColor(138, 51, 166);
                    const poiName = selectedPoi.name.length > 20 ? selectedPoi.name.substring(0, 20) + '...' : selectedPoi.name;
                    pdf.text(poiName, margin, yPosition);
                    pdf.setTextColor(150, 150, 150);
                    pdf.text('Aucun équipement', margin + 70, yPosition);
                    yPosition += 8;
                    rowIndex++;
                }

                // Ligne de séparation entre POIs
                if (poiIndex < selectedPois.length - 1) {
                    pdf.setDrawColor(200, 200, 200);
                    pdf.setLineWidth(0.3);
                    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
                    yPosition += 6;
                }
            });

            // Total général
            yPosition += 5;
            pdf.setDrawColor(138, 51, 166);
            pdf.setLineWidth(0.8);
            pdf.line(margin, yPosition, pageWidth - margin, yPosition);
            yPosition += 8;

            pdf.setFont(undefined, 'bold');
            pdf.setTextColor(46, 46, 46);
            pdf.text('Total général', margin, yPosition);
            pdf.text(grandTotal.toString(), pageWidth - margin - 15, yPosition);

            // Pied de page
            const pageCount = pdf.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                pdf.setPage(i);
                pdf.setFontSize(8);
                pdf.setTextColor(150, 150, 150);
                const date = new Date().toLocaleDateString('fr-FR');
                pdf.text(`Généré le ${date} - Page ${i}/${pageCount}`, margin, 287);
            }

            // Télécharger
            const fileName = selectedPois.length === 1
                ? `equipements_${selectedPois[0].name.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().split('T')[0]}.pdf`
                : `equipements_${selectedPois.length}_points_${new Date().toISOString().split('T')[0]}.pdf`;
            pdf.save(fileName);

            // Fermer le modal
            setIsModalOpen(false);
            setSelectedPoiIds([]);
        } catch (error) {
            console.error('Erreur lors de la génération du PDF:', error);
            alert(`Erreur lors de la génération du PDF: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
        }
    };

    return (
        <>
            <button
                onClick={openModal}
                disabled={isLoading}
                style={{
                    position: "absolute",
                    bottom: "80px",
                    right: "240px",
                    zIndex: 2000,
                    padding: "12px 20px",
                    background: "#C997EA",
                    color: "#2E2E2E",
                    border: "none",
                    borderRadius: "8px",
                    boxShadow: "0 4px 8px rgba(0,0,0,0.3)",
                    cursor: isLoading ? "wait" : "pointer",
                    fontSize: "14px",
                    fontWeight: "bold",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    transition: "all 0.2s ease",
                    opacity: isLoading ? 0.7 : 1
                }}
                onMouseEnter={(e) => {
                    if (!isLoading) {
                        e.currentTarget.style.background = "#B87BD9";
                        e.currentTarget.style.transform = "scale(1.05)";
                    }
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.background = "#C997EA";
                    e.currentTarget.style.transform = "scale(1)";
                }}
            >
                <span style={{ fontSize: "18px" }}>📄</span>
                {isLoading ? 'Chargement...' : 'Imprimer'}
            </button>

            {isModalOpen && (
                <div
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: "rgba(0, 0, 0, 0.5)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 10000
                    }}
                    onClick={() => setIsModalOpen(false)}
                >
                    <div
                        style={{
                            background: "white",
                            borderRadius: "12px",
                            padding: "24px",
                            maxWidth: "500px",
                            width: "90%",
                            maxHeight: "80vh",
                            overflow: "auto",
                            boxShadow: "0 8px 32px rgba(0,0,0,0.3)"
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div style={{
                            background: "#C997EA",
                            color: "#2E2E2E",
                            padding: "16px",
                            margin: "-24px -24px 20px -24px",
                            borderRadius: "12px 12px 0 0",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            position: "sticky",
                            top: "-24px",
                            zIndex: 10
                        }}>
                            <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "bold" }}>
                                Sélectionner les points à imprimer
                            </h2>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                style={{
                                    background: "none",
                                    border: "none",
                                    fontSize: "24px",
                                    cursor: "pointer",
                                    padding: "0",
                                    color: "#2E2E2E",
                                    lineHeight: "1"
                                }}
                            >
                                ×
                            </button>
                        </div>

                        <div style={{ marginBottom: "20px" }}>
                            {pois.length === 0 ? (
                                <p style={{ textAlign: "center", color: "#999" }}>Aucun point d'intérêt trouvé</p>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                    {pois.map((poi) => (
                                        <label
                                            key={poi.id}
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                padding: "12px",
                                                border: "2px solid #e0e0e0",
                                                borderRadius: "8px",
                                                cursor: "pointer",
                                                backgroundColor: selectedPoiIds.includes(poi.id) ? "#f3e5f5" : "white",
                                                borderColor: selectedPoiIds.includes(poi.id) ? "#C997EA" : "#e0e0e0",
                                                transition: "all 0.2s ease"
                                            }}
                                        >
                                            <input
                                                type="checkbox"
                                                value={poi.id}
                                                checked={selectedPoiIds.includes(poi.id)}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setSelectedPoiIds([...selectedPoiIds, poi.id]);
                                                    } else {
                                                        setSelectedPoiIds(selectedPoiIds.filter(id => id !== poi.id));
                                                    }
                                                }}
                                                style={{ marginRight: "12px", cursor: "pointer" }}
                                            />
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontWeight: "bold", color: "#2E2E2E", marginBottom: "4px" }}>
                                                    {poi.name}
                                                </div>
                                                <div style={{ fontSize: "13px", color: "#666" }}>
                                                    {poi.address}
                                                </div>
                                                {poi.equipments && poi.equipments.length > 0 && (
                                                    <div style={{ fontSize: "12px", color: "#8A33A6", marginTop: "4px" }}>
                                                        {poi.equipments.length} équipement{poi.equipments.length > 1 ? 's' : ''}
                                                    </div>
                                                )}
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div style={{
                            display: "flex",
                            gap: "12px",
                            justifyContent: "flex-end",
                            position: "sticky",
                            bottom: "-24px",
                            background: "white",
                            padding: "16px 0 0 0",
                            margin: "0 -24px -24px -24px",
                            paddingLeft: "24px",
                            paddingRight: "24px",
                            paddingBottom: "24px",
                            borderTop: "1px solid #e0e0e0",
                            zIndex: 10
                        }}>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                style={{
                                    padding: "10px 20px",
                                    background: "#e0e0e0",
                                    color: "#2E2E2E",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                    fontWeight: "bold"
                                }}
                            >
                                Annuler
                            </button>
                            <button
                                onClick={generatePDF}
                                disabled={selectedPoiIds.length === 0}
                                style={{
                                    padding: "10px 20px",
                                    background: selectedPoiIds.length > 0 ? "#8A33A6" : "#ccc",
                                    color: "#2E2E2E",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: selectedPoiIds.length > 0 ? "pointer" : "not-allowed",
                                    fontWeight: "bold"
                                }}
                            >
                                Générer le PDF {selectedPoiIds.length > 0 && `(${selectedPoiIds.length})`}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
