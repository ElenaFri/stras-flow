import { Form, useSearchParams } from "react-router";
import { useState, useEffect, useMemo } from "react";
import { findNearestAddress } from "../components/map/utils/reverseGeocoding";
import type { Route } from "./+types/POIModal"
import { API_BASE_URL } from "../components/map/constants";

interface POIModalProps {
    osmFeatures: any;
}

async function Action({ request }: Route.ActionFunctionArgs) {
    const formData = await request.formData();
    const { intent, ...data } = Object.fromEntries(formData);
    if (intent === "create-poi") {
        const response = await fetch(`${API_BASE_URL}/points`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: data.name,
                lat: parseFloat(data.lat),
                lon: parseFloat(data.lon),
                address: data.address || "",
                comment: data.comment || ""
            })
        });
    }

}

export function POIModal({ osmFeatures }: POIModalProps) {
    const [searchParams, setSearchParams] = useSearchParams();

    const isOpen = searchParams.get("poiModal") === "true";
    const poiLat = searchParams.get("poiLat");
    const poiLon = searchParams.get("poiLon");

    // Calculer l'adresse détectée (état dérivé)
    const detectedAddress = useMemo(() => {
        if (poiLat && poiLon && osmFeatures?.features) {
            const lat = parseFloat(poiLat);
            const lon = parseFloat(poiLon);
            return findNearestAddress(lat, lon, osmFeatures.features);
        }
        return "";
    }, [poiLat, poiLon, osmFeatures]);

    // État local pour les champs du formulaire
    const [name, setName] = useState("");
    const [address, setAddress] = useState("");
    const [comment, setComment] = useState("");

    // Initialiser l'adresse avec la détection au montage
    useEffect(() => {
        if (isOpen && detectedAddress && !address) {
            setAddress(detectedAddress);
        }
    }, [isOpen, detectedAddress]);

    // Réinitialiser le formulaire à la fermeture
    useEffect(() => {
        if (!isOpen) {
            setName("");
            setAddress("");
            setComment("");
        }
    }, [isOpen]);

    const handleCancel = () => {
        const params = new URLSearchParams(searchParams);
        params.delete("poiModal");
        params.delete("poiLat");
        params.delete("poiLon");
        setSearchParams(params);
    };

    if (!isOpen) return null;

    return (
        <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 3000
        }}>
            <div style={{
                position: "relative",
                background: "white",
                borderRadius: "8px",
                minWidth: "400px",
                maxWidth: "90%",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
                overflow: "hidden"
            }}>
                {/* Barre de titre draggable */}
                <div className="modal-header" style={{
                    background: "#C997EA",
                    padding: "16px 24px",
                    cursor: "grab",
                    userSelect: "none",
                    borderBottom: "1px solid #ddd",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center"
                }}>
                    <h2 style={{
                        margin: 0,
                        color: "#2E2E2E",
                        fontSize: "18px",
                        fontWeight: "600"
                    }}>
                        Créer un point d'intérêt
                    </h2>
                    <button
                        onClick={handleCancel}
                        type="button"
                        onClick={handleCancel}
                        type="button"
                        style={{
                            background: "transparent",
                            border: "none",
                            color: "#2E2E2E",
                            fontSize: "24px",
                            cursor: "pointer",
                            padding: "0",
                            width: "32px",
                            height: "32px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: "4px",
                            transition: "background 0.2s"
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = "rgba(46, 46, 46, 0.1)"}
                        onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                    >
                        ×
                    </button>
                </div>

                {/* Contenu du modal */}
                <div style={{ padding: "24px" }}>
                    <Form method="POST">
                        <Form method="POST">
                            {/* Affichage des coordonnées */}
                            {poiLat && poiLon && (
                                { poiLat && poiLon && (
                                    <div style={{
                                        marginBottom: "16px",
                                        padding: "12px",
                                        backgroundColor: "#f8f9fa",
                                        borderRadius: "4px",
                                        border: "1px solid #e9ecef"
                                    }}>
                                        <label style={{
                                            display: "block",
                                            marginBottom: "4px",
                                            fontWeight: "bold",
                                            color: "#2E2E2E",
                                            fontSize: "12px"
                                        }}>
                                            Coordonnées GPS :
                                        </label>
                                        <div style={{
                                            fontSize: "14px",
                                            color: "#495057",
                                            fontFamily: "monospace"
                                        }}>
                                            Lat: {parseFloat(poiLat).toFixed(6)}, Lon: {parseFloat(poiLon).toFixed(6)}
                                            Lat: {parseFloat(poiLat).toFixed(6)}, Lon: {parseFloat(poiLon).toFixed(6)}
                                        </div>
                                    </div>
                                )}

                            <div style={{ marginBottom: "16px" }}>
                                <label style={{
                                    display: "block",
                                    marginBottom: "8px",
                                    fontWeight: "bold",
                                    color: "#2E2E2E"
                                }}>
                                    Nom du lieu :
                                </label>
                                <input
                                    type="text"
                                    name="name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Ex: Place Kléber"
                                    style={{
                                        width: "100%",
                                        padding: "10px",
                                        border: "1px solid #ddd",
                                        borderRadius: "4px",
                                        fontSize: "14px",
                                        color: "#2E2E2E",
                                        backgroundColor: "white",
                                        boxSizing: "border-box"
                                    }}
                                    autoFocus
                                />
                            </div>

                            <div style={{ marginBottom: "16px" }}>
                                <label style={{
                                    display: "block",
                                    marginBottom: "8px",
                                    fontWeight: "bold",
                                    color: "#2E2E2E"
                                }}>
                                    Adresse :
                                </label>
                                <input
                                    type="text"
                                    name="address"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    placeholder="Rue détectée automatiquement"
                                    style={{
                                        width: "100%",
                                        padding: "10px",
                                        border: "1px solid #ddd",
                                        borderRadius: "4px",
                                        fontSize: "14px",
                                        color: "#2E2E2E",
                                        backgroundColor: address ? "white" : "#f8f9fa",
                                        backgroundColor: address ? "white" : "#f8f9fa",
                                        boxSizing: "border-box",
                                        fontStyle: address ? "normal" : "italic"
                                    fontStyle: address ? "normal" : "italic"
                                    }}
                                />
                            </div>

                            <div style={{ marginBottom: "24px" }}>
                                <label style={{
                                    display: "block",
                                    marginBottom: "8px",
                                    fontWeight: "bold",
                                    color: "#2E2E2E"
                                }}>
                                    Commentaire (optionnel) :
                                </label>
                                <textarea
                                    name="comment"
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    placeholder="Informations supplémentaires..."
                                    rows={3}
                                    style={{
                                        width: "100%",
                                        padding: "10px",
                                        border: "1px solid #ddd",
                                        borderRadius: "4px",
                                        fontSize: "14px",
                                        color: "#2E2E2E",
                                        backgroundColor: "white",
                                        boxSizing: "border-box",
                                        fontFamily: "inherit",
                                        resize: "vertical"
                                    }}
                                />
                            </div>

                            <input type="hidden" name="lat" value={poiLat || ""} />
                            <input type="hidden" name="lon" value={poiLon || ""} />

                            <div style={{
                                display: "flex",
                                gap: "12px",
                                justifyContent: "flex-end"
                            }}>
                                <button
                                    type="button"
                                    onClick={handleCancel}
                                    type="button"
                                    onClick={handleCancel}
                                    style={{
                                        padding: "10px 20px",
                                        border: "1px solid #ddd",
                                        background: "white",
                                        color: "#2E2E2E",
                                        borderRadius: "4px",
                                        cursor: "pointer",
                                        fontSize: "14px",
                                        fontWeight: "bold"
                                    }}
                                >
                                    Annuler
                                </button>
                                <button
                                    type="submit"
                                    name="intent"
                                    value="create-poi"
                                    style={{
                                        padding: "10px 20px",
                                        border: "none",
                                        background: "#8A33A6",
                                        color: "white",
                                        borderRadius: "4px",
                                        cursor: "pointer",
                                        fontSize: "14px",
                                        fontWeight: "bold"
                                    }}
                                >
                                    Créer le point d'intérêt
                                    <button
                                        type="submit"
                                        name="intent"
                                        value="create-poi"
                                        style={{
                                            padding: "10px 20px",
                                            border: "none",
                                            background: "#8A33A6",
                                            color: "white",
                                            borderRadius: "4px",
                                            cursor: "pointer",
                                            fontSize: "14px",
                                            fontWeight: "bold"
                                        }}
                                    >
                                        Créer le point d'intérêt
                                    </button>
                            </div>
                        </Form>
                </div>
            </div>
        </div>
    );
}
