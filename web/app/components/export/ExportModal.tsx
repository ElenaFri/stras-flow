import { useSearchParams, useLoaderData } from "react-router";
import { useEffect, useState, useRef } from "react";
import type { POI } from '../map/types';
import { generatePOIPDF } from './generatePOIPDF';

interface ExportModalProps {
    mapInstance?: any;
}

export function ExportModal({ mapInstance }: ExportModalProps) {
    const [searchParams, setSearchParams] = useSearchParams();
    const { pois, projects } = useLoaderData() as { pois: POI[], projects: any[] };
    const [isGenerating, setIsGenerating] = useState(false);
    const hasGenerated = useRef(false);
    
    const isOpen = searchParams.get("exportModal") === "pdf";
    const shouldGenerate = searchParams.get("pdfGenerating") === "true";
    const selectedEventId = searchParams.get("eventId") ? Number(searchParams.get("eventId")) : null;
    
    // Récupérer l'événement sélectionné et filtrer les POIs
    const selectedEvent = selectedEventId ? projects.find((p: any) => p.id === selectedEventId) : null;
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
            const eventName = selectedEvent?.name || "Tous les projets";
            
            generatePOIPDF({
                pois: poisToExport,
                selectedEvent: eventName,
                mapInstance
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
                cursor: isGenerating ? "wait" : "default"
            }}
            onClick={handleClose}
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
                    cursor: isGenerating ? "wait" : "default"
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
                        Générer le PDF
                    </h2>
                    <button
                        onClick={handleClose}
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
                        value={selectedEventId || ''}
                        onChange={(e) => {
                            const value = e.target.value;
                            const params = new URLSearchParams(searchParams);
                            if (value) {
                                params.set("eventId", value);
                            } else {
                                params.delete("eventId");
                            }
                            setSearchParams(params);
                        }}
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
                            color: selectedEventId ? "#2E2E2E" : "#999",
                            fontWeight: "500"
                        }}
                    >
                        <option value="" style={{ color: "#999" }}>Tous les projets</option>
                        {projects.map((project: any) => (
                            <option key={project.id} value={project.id} style={{ color: "#2E2E2E" }}>
                                {project.name}
                            </option>
                        ))}
                    </select>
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
            </div>
        </div>
    );
}
