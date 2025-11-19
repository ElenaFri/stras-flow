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

        setIsLoading(true);
        try {
            const { jsPDF } = await import('jspdf');
            const selectedPois = pois.filter(poi => selectedPoiIds.includes(poi.id));

            if (selectedPois.length === 0) {
                alert('Points d\'intérêt introuvables');
                setIsLoading(false);
                return;
            }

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

            // Titre
            pdf.setFontSize(18);
            pdf.setTextColor(0, 0, 0);
            pdf.text('Carte des équipements - Points sélectionnés', margin, yPosition);
            yPosition += 3;

            // Ligne sous le titre
            pdf.setDrawColor(0, 0, 0);
            pdf.setLineWidth(0.5);
            pdf.line(margin, yPosition, pageWidth - margin, yPosition);
            yPosition += 8;

            // Date
            pdf.setFontSize(10);
            pdf.setTextColor(80, 80, 80);
            const date = new Date().toLocaleDateString('fr-FR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            pdf.text(`Généré le ${date}`, margin, yPosition);
            yPosition += 10;

            // Zone de carte simplifiée (cadre)
            const mapHeight = 100;
            pdf.setDrawColor(0, 0, 0);
            pdf.setLineWidth(0.3);
            pdf.rect(margin, yPosition, pageWidth - 2 * margin, mapHeight);

            // Dessiner les POIs sur le plan
            const mapWidth = pageWidth - 2 * margin;
            const centerX = margin + mapWidth / 2;
            const centerY = yPosition + mapHeight / 2;

            selectedPois.forEach((poi, index) => {
                // Disposer les POIs en cercle
                const angle = (index / selectedPois.length) * 2 * Math.PI;
                const radius = Math.min(mapWidth, mapHeight) * 0.35;
                const x = centerX + radius * Math.cos(angle);
                const y = centerY + radius * Math.sin(angle);

                // Dessiner le marqueur (cercle)
                pdf.setFillColor(255, 255, 255);
                pdf.setDrawColor(0, 0, 0);
                pdf.setLineWidth(0.5);
                pdf.circle(x, y, 3, 'FD');

                // Numéro du POI
                pdf.setFontSize(8);
                pdf.setTextColor(0, 0, 0);
                pdf.text((index + 1).toString(), x - 1, y + 1);
            });

            yPosition += mapHeight + 10;

            // Liste des POIs avec équipements
            pdf.setFontSize(12);
            pdf.setTextColor(0, 0, 0);
            pdf.text('Détail des points d\'intérêt:', margin, yPosition);
            yPosition += 8;

            // Tableau
            pdf.setFontSize(10);
            const colWidths = [15, 70, 80, 50, 30];
            const startX = margin;

            // En-tête
            pdf.setDrawColor(0, 0, 0);
            pdf.setLineWidth(0.3);
            pdf.rect(startX, yPosition - 6, pageWidth - 2 * margin, 8);
            pdf.text('N°', startX + 2, yPosition);
            pdf.text('Point d\'intérêt', startX + colWidths[0] + 2, yPosition);
            pdf.text('Adresse', startX + colWidths[0] + colWidths[1] + 2, yPosition);
            pdf.text('Équipements', startX + colWidths[0] + colWidths[1] + colWidths[2] + 2, yPosition);
            pdf.text('Total', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 2, yPosition);
            yPosition += 8;

            // Contenu
            let grandTotal = 0;
            selectedPois.forEach((poi, index) => {
                if (yPosition > pageHeight - 20) {
                    pdf.addPage();
                    yPosition = margin;
                }

                const rowHeight = Math.max(8, poi.equipments.length * 5 + 6);
                pdf.rect(startX, yPosition - 6, pageWidth - 2 * margin, rowHeight);

                // Numéro
                pdf.text((index + 1).toString(), startX + 2, yPosition);

                // Nom du POI
                const poiName = poi.name.length > 25 ? poi.name.substring(0, 25) + '...' : poi.name;
                pdf.text(poiName, startX + colWidths[0] + 2, yPosition);

                // Adresse
                const address = poi.address ? (poi.address.length > 30 ? poi.address.substring(0, 30) + '...' : poi.address) : '-';
                pdf.text(address, startX + colWidths[0] + colWidths[1] + 2, yPosition);

                // Équipements
                let eqY = yPosition;
                let poiTotal = 0;
                if (poi.equipments && poi.equipments.length > 0) {
                    poi.equipments.forEach(eq => {
                        const typeName = eq.type?.name || `Type #${eq.typeId}`;
                        const shortName = typeName.length > 20 ? typeName.substring(0, 20) + '...' : typeName;
                        pdf.setFontSize(8);
                        pdf.text(`${shortName} (${eq.quantity})`, startX + colWidths[0] + colWidths[1] + colWidths[2] + 2, eqY);
                        eqY += 4;
                        poiTotal += eq.quantity;
                    });
                    pdf.setFontSize(10);
                } else {
                    pdf.text('-', startX + colWidths[0] + colWidths[1] + colWidths[2] + 2, yPosition);
                }

                // Total du POI
                pdf.text(poiTotal.toString(), startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 2, yPosition);
                grandTotal += poiTotal;

                yPosition += rowHeight;
            });

            // Total général
            yPosition += 2;
            pdf.setLineWidth(0.8);
            pdf.line(margin, yPosition, pageWidth - margin, yPosition);
            yPosition += 6;
            pdf.setFontSize(11);
            pdf.text('TOTAL GÉNÉRAL:', margin + 2, yPosition);
            pdf.text(grandTotal.toString(), startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 2, yPosition);            // Télécharger
            const fileName = selectedPois.length === 1
                ? `carte_${selectedPois[0].name.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().split('T')[0]}.pdf`
                : `carte_${selectedPois.length}_points_${new Date().toISOString().split('T')[0]}.pdf`;
            pdf.save(fileName);

            // Fermer le modal
            setIsModalOpen(false);
            setSelectedPoiIds([]);
        } catch (error) {
            console.error('Erreur lors de la génération du PDF:', error);
            alert(`Erreur lors de la génération du PDF: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
        } finally {
            setIsLoading(false);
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
