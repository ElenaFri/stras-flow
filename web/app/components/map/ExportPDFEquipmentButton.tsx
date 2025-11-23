import { useState } from 'react';
import { domToPng } from 'modern-screenshot';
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
    zipCode?: string;
    city?: string;
    comment?: string;
    photos?: string[];
    equipments: Equipment[];
    lat?: number;
    lon?: number;
}

interface Props {
    mapInstance?: any;
}

export function ExportPDFEquipmentButton({ mapInstance }: Props) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [pois, setPois] = useState<POI[]>([]);
    const [selectedPoiIds, setSelectedPoiIds] = useState<number[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState('');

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
            alert('Veuillez sélectionner un point d\'intérêt');
            return;
        }

        setIsLoading(true);

        // Petit délai pour forcer le re-render avec cursor wait
        await new Promise(resolve => setTimeout(resolve, 50));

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

            // Titre de la manifestation
            pdf.setFontSize(20);
            pdf.setTextColor(0, 0, 0);
            pdf.text('Courses de Strasbourg', pageWidth / 2, yPosition, { align: 'center' });
            yPosition += 8;

            // Dates de la manifestation
            pdf.setFontSize(12);
            pdf.setTextColor(60, 60, 60);
            pdf.text('Du 15 au 17 mai 2026', pageWidth / 2, yPosition, { align: 'center' });
            yPosition += 6;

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

            // Fermer le modal avant la capture
            setIsModalOpen(false);

            // Attendre que le modal se ferme
            await new Promise(resolve => setTimeout(resolve, 100));

            // Recentrer et zoomer sur le premier POI sélectionné
            if (mapInstance && selectedPois.length > 0) {
                const firstPoi = selectedPois[0];
                if (firstPoi.lat && firstPoi.lon) {
                    // Recentrer la carte sur le POI avec un zoom plus élevé
                    mapInstance.setView([firstPoi.lat, firstPoi.lon], 18, {
                        animate: false
                    });
                    // Attendre que le rendu soit terminé
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            }

            // Capture d'écran optimisée de la carte
            const mapContainer = document.querySelector('.leaflet-container') as HTMLElement;
            if (!mapContainer) {
                alert('Carte non trouvée');
                setIsLoading(false);
                return;
            }

            let dataUrl;
            try {
                // Optimisations : scale réduit à 1, quality à 0.8
                dataUrl = await domToPng(mapContainer, {
                    backgroundColor: '#ffffff',
                    scale: 1,
                    quality: 0.8
                });
            } catch (error) {
                console.error('Erreur modern-screenshot:', error);
                throw error;
            }

            // Conversion directe en Image (pas de canvas intermédiaire)
            const img = new Image();
            await new Promise<void>((resolve, reject) => {
                img.onload = () => resolve();
                img.onerror = reject;
                img.src = dataUrl;
            });

            // Dimensions de la zone carte dans le PDF
            const mapHeight = 130;
            const mapWidth = pageWidth - 2 * margin;

            // Ajouter directement le dataUrl (format JPEG pour réduire la taille)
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

            // Colonnes du tableau: N° | Nom | Adresse | Commentaire | Nb Photos | Équipements | Quantités
            const colWidths = [10, 30, 40, 70, 12, 50, 13];
            const startX = margin;

            // En-tête du tableau
            pdf.setDrawColor(0, 0, 0);
            pdf.setLineWidth(0.3);
            pdf.setFillColor(240, 240, 240);
            pdf.rect(startX, yPosition - 6, pageWidth - 2 * margin, 8, 'FD');
            pdf.setFontSize(9);
            pdf.setFont('helvetica', 'bold');
            pdf.text('N°', startX + 2, yPosition);
            pdf.text('Nom POI', startX + colWidths[0] + 2, yPosition);
            pdf.text('Adresse', startX + colWidths[0] + colWidths[1] + 2, yPosition);
            pdf.text('Commentaire', startX + colWidths[0] + colWidths[1] + colWidths[2] + 2, yPosition);
            pdf.text('Photos', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 2, yPosition);
            pdf.text('Équipements', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + 2, yPosition);
            pdf.text('Qté', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + colWidths[5] + 2, yPosition);
            pdf.setFont('helvetica', 'normal');
            yPosition += 8;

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
                    pdf.setDrawColor(0, 0, 0);
                    pdf.setLineWidth(0.3);
                    pdf.setFillColor(240, 240, 240);
                    pdf.rect(startX, yPosition - 6, pageWidth - 2 * margin, 8, 'FD');
                    pdf.setFontSize(9);
                    pdf.setFont('helvetica', 'bold');
                    pdf.setTextColor(0, 0, 0);
                    pdf.text('N°', startX + 2, yPosition);
                    pdf.text('Nom POI', startX + colWidths[0] + 2, yPosition);
                    pdf.text('Adresse', startX + colWidths[0] + colWidths[1] + 2, yPosition);
                    pdf.text('Commentaire', startX + colWidths[0] + colWidths[1] + colWidths[2] + 2, yPosition);
                    pdf.text('Photos', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + 2, yPosition);
                    pdf.text('Équipements', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + 2, yPosition);
                    pdf.text('Qté', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + colWidths[5] + 2, yPosition);
                    pdf.setFont('helvetica', 'normal');
                    yPosition += 8;
                }

                const rowStartY = yPosition;

                // N°
                pdf.setFontSize(9);
                pdf.text((index + 1).toString(), startX + 2, yPosition);

                // Nom du POI
                const poiNameLines = pdf.splitTextToSize(poi.name, colWidths[1] - 4);
                pdf.text(poiNameLines, startX + colWidths[0] + 2, yPosition);

                // Adresse complète avec code postal et ville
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

                        // Quantité
                        pdf.text(eq.quantity.toString(), startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + colWidths[5] + 2, eqY);

                        eqY += Math.max(5, eqLines.length * 4.5);
                        poiTotal += eq.quantity;
                    });
                } else {
                    pdf.setFontSize(8);
                    pdf.text('-', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + 2, yPosition);
                    pdf.text('-', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3] + colWidths[4] + colWidths[5] + 2, yPosition);
                }

                grandTotal += poiTotal;

                // Calculer la hauteur de la ligne en tenant compte de tous les éléments
                const equipmentHeight = eqY - rowStartY;
                const rowHeight = Math.max(equipmentHeight + 4, textMaxHeight + 6, 10);

                // Dessiner le cadre de la ligne (S = Stroke only, pas de remplissage)
                pdf.rect(startX, rowStartY - 6, pageWidth - 2 * margin, rowHeight, 'S');

                yPosition = rowStartY + rowHeight;
            });

            // Total général
            if (yPosition > pageHeight - 20) {
                // Numéroter la page avant d'en ajouter une nouvelle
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

            // Charger
            const fileName = selectedPois.length === 1
                ? `carte_${selectedPois[0].name.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().split('T')[0]}.pdf`
                : `carte_${selectedPois.length}_points_${new Date().toISOString().split('T')[0]}.pdf`;
            pdf.save(fileName);

            // Réinitialiser la sélection
            setSelectedPoiIds([]);
        } catch (error) {
            console.error('Erreur lors de la génération du PDF:', error);
            console.error('Stack trace:', error instanceof Error ? error.stack : 'N/A');
            const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
            alert(`Erreur lors de la génération du PDF: ${errorMessage}`);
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
                        zIndex: 10000,
                        cursor: isLoading ? "wait" : "default"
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
                            boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
                            cursor: isLoading ? "wait" : "default"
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
                            <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold", color: "#2E2E2E" }}>
                                Événement:
                            </label>
                            <select
                                value={selectedEvent}
                                onChange={(e) => setSelectedEvent(e.target.value)}
                                style={{
                                    width: "100%",
                                    padding: "10px 12px",
                                    border: "2px solid #C997EA",
                                    borderRadius: "8px",
                                    fontSize: "14px",
                                    backgroundColor: "white",
                                    cursor: "pointer",
                                    appearance: "none",
                                    backgroundImage: "url('data:image/svg+xml;charset=UTF-8,%3csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23C997EA%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3e%3cpolyline points=%276 9 12 15 18 9%27%3e%3c/polyline%3e%3c/svg%3e')",
                                    backgroundRepeat: "no-repeat",
                                    backgroundPosition: "right 10px center",
                                    backgroundSize: "20px",
                                    paddingRight: "40px",
                                    color: selectedEvent ? "#2E2E2E" : "#999",
                                    fontWeight: selectedEvent ? "500" : "normal"
                                }}
                            >
                                <option value="">Sélectionner l'événement</option>
                                <option value="courses-strasbourg">Courses de Strasbourg - Du 15 au 17 mai 2026</option>
                            </select>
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
                                                type="radio"
                                                name="selectedPoi"
                                                value={poi.id}
                                                checked={selectedPoiIds.includes(poi.id)}
                                                onChange={() => {
                                                    setSelectedPoiIds([poi.id]);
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
                                disabled={selectedPoiIds.length === 0 || isLoading}
                                style={{
                                    padding: "10px 20px",
                                    background: (selectedPoiIds.length > 0 && !isLoading) ? "#8A33A6" : "#ccc",
                                    color: "#2E2E2E",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: isLoading ? "wait" : (selectedPoiIds.length > 0 ? "pointer" : "not-allowed"),
                                    fontWeight: "bold"
                                }}
                            >
                                {isLoading ? "Génération en cours..." : `Générer le PDF ${selectedPoiIds.length > 0 ? `(${selectedPoiIds.length})` : ''}`}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
