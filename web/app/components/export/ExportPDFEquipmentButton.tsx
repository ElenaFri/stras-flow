import { useState } from 'react';
import { API_BASE_URL } from "../map/constants";
import type { POI } from '../map/types';
import { generatePOIPDF } from './generatePOIPDF';
import { ExportModal } from './ExportModal';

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

interface Props {
    mapInstance?: any;
}

export function ExportPDFEquipmentButton({ mapInstance }: Props) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [pois, setPois] = useState<POI[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);

    const openModal = async () => {
        setIsGenerating(true);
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
            setIsGenerating(false);
        }
    };

    const handleExport = async () => {
        setIsGenerating(true);

        try {
            if (pois.length === 0) {
                alert('Aucun point d\'intérêt trouvé');
                setIsGenerating(false);
                return;
            }

            // Fermer le modal avant la capture
            setIsModalOpen(false);
            await new Promise(resolve => setTimeout(resolve, 100));

            // Générer le PDF
            await generatePOIPDF({
                pois,
                selectedEvent: 'courses_strasbourg',
                mapInstance
            });
        } catch (error) {
            console.error('Erreur lors de la génération du PDF:', error);
            alert('Erreur lors de la génération du PDF');
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <>
            <button
                onClick={openModal}
                disabled={isGenerating}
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
                    cursor: isGenerating ? "wait" : "pointer",
                    fontSize: "14px",
                    fontWeight: "bold",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    transition: "all 0.2s ease",
                    opacity: isGenerating ? 0.7 : 1
                }}
                onMouseEnter={(e) => {
                    if (!isGenerating) {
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
                {isGenerating ? 'Chargement...' : 'Imprimer'}
            </button>

            <ExportModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onExport={handleExport}
                pois={pois}
                isGenerating={isGenerating}
            />
        </>
    );
}
