import { useSearchParams, useLoaderData } from "react-router";
import { useEffect, useState, useRef } from "react";
import type { POI } from '../map/types';
import { generatePOIPDF } from './generatePOIPDF';
import { DraggableModal } from '~/components/common/DraggableModal';

interface ExportModalProps {
    mapInstance?: any;
}

export function ExportModal({ mapInstance }: ExportModalProps) {
    const [searchParams, setSearchParams] = useSearchParams();
    const { pois, events } = useLoaderData() as { pois: POI[], events: any[] };
    const [isGenerating, setIsGenerating] = useState(false);
    const hasGenerated = useRef(false);
    
    const isOpen = searchParams.get("exportModal") === "pdf";
    const shouldGenerate = searchParams.get("pdfGenerating") === "true";
    const selectedEventId = searchParams.get("eventId") ? Number(searchParams.get("eventId")) : null;
    
    // Récupérer l'événement sélectionné et filtrer les POIs
    const selectedEvent = selectedEventId ? events.find((e: any) => e.id === selectedEventId) : null;
    const filteredPois = selectedEventId 
        ? pois.filter((poi: POI) => {
            return selectedEvent?.geometries?.some((geom: any) => 
                geom.points?.some((p: any) => p.id === poi.id)
            );
        })
        : pois;
    
    // Générer le PDF quand le flag est activé
    useEffect(() => {
        if (shouldGenerate && !hasGenerated.current && mapInstance) {
            hasGenerated.current = true;
            setIsGenerating(true);
            
            // Capturer les valeurs au moment du déclenchement
            const poisToExport = filteredPois;
            const eventName = selectedEvent?.title || "Tous les événements";
            
            generatePOIPDF({
                pois: poisToExport,
                selectedEvent: eventName,
                mapInstance,
                startDate: selectedEvent?.startDate,
                endDate: selectedEvent?.endDate
            })
                .then(() => {
                    // Succès - fermer le modal
                    const params = new URLSearchParams(searchParams);
                    params.delete("exportModal");
                    params.delete("pdfGenerating");
                    setSearchParams(params);
                    hasGenerated.current = false;
                })
                .catch((error) => {
                    console.error("Erreur lors de la génération du PDF:", error);
                    alert("Erreur lors de la génération du PDF. Veuillez réessayer.");
                    // Réinitialiser les flags
                    const params = new URLSearchParams(searchParams);
                    params.delete("pdfGenerating");
                    setSearchParams(params);
                    hasGenerated.current = false;
                })
                .finally(() => {
                    setIsGenerating(false);
                });
        }
    }, [shouldGenerate, mapInstance]);
    
    if (!isOpen) return null;

    const handleClose = () => {
        if (isGenerating) return; // Ne pas fermer pendant la génération
        const params = new URLSearchParams(searchParams);
        params.delete("exportModal");
        params.delete("pdfGenerating");
        setSearchParams(params);
        hasGenerated.current = false;
    };

    return (
            <DraggableModal
            isOpen={isOpen}
            onClose={handleClose}
            title="Générer le PDF"
            width="500px"
            maxHeight="80vh"
        >

                <div style={{ marginBottom: "20px" }}>
                    <div style={{ 
                        padding: "16px", 
                        background: "#f3e8ff", 
                        borderRadius: "8px",
                        border: "2px solid #C997EA"
                    }}>
                        <p style={{ margin: "0 0 8px 0", fontWeight: "bold", color: "#2E2E2E" }}>
                            Événement sélectionné:
                        </p>
                        <p style={{ margin: 0, fontSize: "16px", color: "#8A33A6", fontWeight: "600" }}>
                            {selectedEvent?.title || "Aucun événement sélectionné"}
                        </p>
                    </div>
                </div>

                <div style={{ 
                    padding: "16px", 
                    background: "#f8f9fa", 
                    borderRadius: "8px",
                    marginBottom: "20px",
                    textAlign: "center",
                    color: "#666"
                }}>
                    <p style={{ margin: 0, fontSize: "14px" }}>
                        📍 {filteredPois.length} point{filteredPois.length > 1 ? 's' : ''} d'intérêt {filteredPois.length > 1 ? 'seront affichés' : 'sera affiché'} dans le PDF
                    </p>
                </div>                <div style={{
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
                        onClick={handleClose}
                        disabled={isGenerating}
                        style={{
                            padding: "10px 20px",
                            background: "#e0e0e0",
                            color: "#2E2E2E",
                            border: "none",
                            borderRadius: "6px",
                            cursor: isGenerating ? "not-allowed" : "pointer",
                            fontWeight: "bold"
                        }}
                    >
                        Annuler
                    </button>
                    <button
                        onClick={() => {
                            if (!mapInstance) {
                                alert("La carte n'est pas encore chargée. Veuillez patienter.");
                                return;
                            }
                            if (isGenerating || hasGenerated.current) {
                                return; // Empêcher les clics multiples
                            }
                            const params = new URLSearchParams(searchParams);
                            params.set("pdfGenerating", "true");
                            setSearchParams(params);
                        }}
                        disabled={isGenerating || !mapInstance}
                        style={{
                            padding: "10px 20px",
                            background: isGenerating || !mapInstance ? "#ccc" : "#8A33A6",
                            color: "#2E2E2E",
                            border: "none",
                            borderRadius: "6px",
                            cursor: isGenerating || !mapInstance ? "wait" : "pointer",
                            fontWeight: "bold"
                        }}
                    >
                        {isGenerating ? "Génération en cours..." : !mapInstance ? "Chargement..." : "Générer le PDF"}
                    </button>
                </div>
        </DraggableModal>
    );
}
