import { useSearchParams } from "react-router";
import type { POI } from "./types";
import { DraggableModal } from "~/components/common/DraggableModal";
import { useState } from "react";

interface POIInfoModalProps {
    pois: POI[];
}

export function POIInfoModal({ pois }: POIInfoModalProps) {
    const [searchParams, setSearchParams] = useSearchParams();
    const poiIdParam = searchParams.get("poiInfoId");
    const poiId = poiIdParam ? Number(poiIdParam) : null;
    const poi = poiId ? pois.find((p) => p.id === poiId) : undefined;
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!poiIdParam) return null;

    const handleClose = () => {
        const params = new URLSearchParams(searchParams);
        params.delete("poiInfoId");
        setSearchParams(params, { replace: true });
    };

    const handleMarkAsCompleted = async () => {
        if (!poi || isSubmitting) return;

        setIsSubmitting(true);
        try {
            const response = await fetch(`http://${typeof window !== "undefined" ? window.location.hostname : "localhost"}:4000/api/points/${poi.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ treated: true }),
            });

            if (response.ok) {
                // Fermer le modal et recharger la page pour mettre à jour la carte
                handleClose();
                window.location.reload();
            } else {
                console.error("Erreur lors de la mise à jour du POI");
                alert("Erreur lors de la mise à jour du POI");
            }
        } catch (error) {
            console.error("Erreur réseau:", error);
            alert("Erreur réseau lors de la mise à jour du POI");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <DraggableModal
            isOpen={!!poiIdParam}
            onClose={handleClose}
            title="Point d'intérêt"
            width="340px"
        >
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ fontSize: "16px", fontWeight: 700, color: "#2E2E2E" }}>
                    {poi?.name || "Point d'intérêt"}
                </div>
                {poi?.comment && (
                    <div
                        style={{ fontSize: "14px", color: "#4A5568" }}
                    >
                        {poi.comment}
                    </div>
                )}

                {poi?.address && (
                    <div
                        style={{
                            padding: "10px 12px",
                            background: "#f8f9fa",
                            borderRadius: "6px",
                            border: "1px solid #e9ecef",
                            fontSize: "14px",
                            color: "#4A5568",
                        }}
                    >
                        {poi.address}
                    </div>
                )}

                {poi?.photos && Array.isArray(poi.photos) && poi.photos.length > 0 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {poi.photos.map((photoName, index) => {
                            const photoUrl = `http://${typeof window !== "undefined" ? window.location.hostname : "localhost"}:4000/photos/${photoName}`;
                            return (
                                <img
                                    key={index}
                                    src={photoUrl}
                                    alt={`Photo ${index + 1} du POI`}
                                    style={{
                                        width: "100%",
                                        borderRadius: "6px",
                                        border: "1px solid #e9ecef",
                                    }}
                                />
                            );
                        })}
                    </div>
                )}

                {!poi && (
                    <div style={{ color: "#B00020", fontSize: "13px" }}>
                        Ce point d'intérêt n'est plus disponible.
                    </div>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                    {poi && !poi.treated && (
                        <button
                            type="button"
                            onClick={handleMarkAsCompleted}
                            disabled={isSubmitting}
                            style={{
                                padding: "10px 16px",
                                borderRadius: "6px",
                                border: "none",
                                background: "#8A33A6",
                                color: "white",
                                fontWeight: 700,
                                cursor: isSubmitting ? "not-allowed" : "pointer",
                                opacity: isSubmitting ? 0.6 : 1,
                            }}
                        >
                            {isSubmitting ? "..." : "Terminé"}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleClose}
                        style={{
                            padding: "10px 16px",
                            borderRadius: "6px",
                            border: "1px solid #8A33A6",
                            background: "white",
                            color: "#8A33A6",
                            fontWeight: 700,
                            cursor: "pointer",
                        }}
                    >
                        Fermer
                    </button>
                </div>
            </div>
        </DraggableModal>
    );
}
