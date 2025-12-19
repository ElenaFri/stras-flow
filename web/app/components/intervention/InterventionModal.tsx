import React, { useState } from "react";
import { DraggableModal } from "~/components/common/DraggableModal";

interface Point {
    id: number;
    name: string;
    address?: string;
    expectedInstall?: string;
    expectedRemove?: string;
    lat: number;
    lon: number;
    comment?: string;
}

interface InterventionModalProps {
    point: Point;
    onClose: () => void;
    onSave: (pointId: number, expectedInstall?: string, expectedRemove?: string) => Promise<void>;
}

export function InterventionModal({ point, onClose, onSave }: InterventionModalProps) {
    const [expectedInstall, setExpectedInstall] = useState(
        point.expectedInstall ? new Date(point.expectedInstall).toISOString().slice(0, 16) : ""
    );
    const [expectedRemove, setExpectedRemove] = useState(
        point.expectedRemove ? new Date(point.expectedRemove).toISOString().slice(0, 16) : ""
    );
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        
        try {
            await onSave(
                point.id,
                expectedInstall ? new Date(expectedInstall).toISOString() : undefined,
                expectedRemove ? new Date(expectedRemove).toISOString() : undefined
            );
            onClose();
        } catch (error) {
            console.error('Erreur:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <DraggableModal
            isOpen={true}
            onClose={onClose}
            title="Planifier les interventions"
            width="600px"
            maxHeight="90vh"
        >
                    {/* Informations du point */}
                    <div style={{ marginBottom: "1.5rem", padding: "1rem", backgroundColor: "#f9f9f9", borderRadius: "4px" }}>
                        <div style={{ fontWeight: 600, color: "#000", marginBottom: "0.5rem", fontSize: "1.1rem" }}>
                            {point.name}
                        </div>
                        <div style={{ fontSize: "0.9rem", color: "#666", marginBottom: "0.25rem" }}>
                            {point.address || "Adresse non renseignée"}
                        </div>
                        {point.comment && (
                            <div style={{ fontSize: "0.9rem", color: "#666", marginTop: "0.5rem" }}>
                                {point.comment}
                            </div>
                        )}
                    </div>

                    <form onSubmit={handleSubmit}>
                        {/* Date et heure de pose */}
                        <div style={{ marginBottom: "1.5rem" }}>
                            <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "500", color: "#000" }}>
                                Date et heure de pose prévue
                            </label>
                            <input
                                type="datetime-local"
                                value={expectedInstall}
                                onChange={(e) => setExpectedInstall(e.target.value)}
                                style={{
                                    width: "100%",
                                    padding: "0.5rem",
                                    border: "1px solid #ddd",
                                    borderRadius: "4px",
                                    fontSize: "1rem",
                                    color: "#000"
                                }}
                            />
                        </div>

                        {/* Date et heure de dépose */}
                        <div style={{ marginBottom: "1.5rem" }}>
                            <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: "500", color: "#000" }}>
                                Date et heure de dépose prévue
                            </label>
                            <input
                                type="datetime-local"
                                value={expectedRemove}
                                onChange={(e) => setExpectedRemove(e.target.value)}
                                style={{
                                    width: "100%",
                                    padding: "0.5rem",
                                    border: "1px solid #ddd",
                                    borderRadius: "4px",
                                    fontSize: "1rem",
                                    color: "#000"
                                }}
                            />
                        </div>

                        {/* Boutons */}
                        <div style={{ display: "flex", gap: "1rem", justifyContent: "flex-end" }}>
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSubmitting}
                                style={{
                                    padding: "0.5rem 1rem",
                                    border: "1px solid #ddd",
                                    borderRadius: "4px",
                                    backgroundColor: "white",
                                    color: "#000",
                                    fontWeight: "bold",
                                    cursor: isSubmitting ? "not-allowed" : "pointer",
                                    opacity: isSubmitting ? 0.5 : 1
                                }}
                            >
                                Annuler
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                style={{
                                    padding: "0.5rem 1rem",
                                    border: "none",
                                    borderRadius: "4px",
                                    backgroundColor: "#8A33A6",
                                    color: "white",
                                    fontWeight: "bold",
                                    cursor: isSubmitting ? "not-allowed" : "pointer",
                                    opacity: isSubmitting ? 0.5 : 1
                                }}
                            >
                                {isSubmitting ? "Enregistrement..." : "Enregistrer"}
                            </button>
                        </div>
                    </form>
        </DraggableModal>
    );
}
