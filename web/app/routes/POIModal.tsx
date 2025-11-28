import type { Route } from "./+types/POIModal";
import type { POIModal as POIModalState } from "../components/map/types";
import { Form } from "react-router";
import { API_BASE_URL } from "../components/map/constants";

async function Action({ request }: Route.ActionArgs) {
    const formData = await request.formData();
    const { intent, ...data } = Object.fromEntries(formData);
    if (intent === "save") {
        const responce = await fetch(`${API_BASE_URL}/point/${data.poiId}`)
        if (!responce.ok) {
            throw new Error("Failed to save POI");
        }
    }
}

interface POIModalProps {
    modal: POIModalState;
    onUpdate: (updater: (prev: POIModalState) => POIModalState) => void;
    onSubmit: () => void;
    onCancel: () => void;
}


export function POIModal({ modal }: POIModalProps) {

    if (!modal.isOpen) return null;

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
                    <Form method="post">
                        {/* Affichage des coordonnées */}
                        {modal.coordinates && (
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
                                    Lat: {modal.coordinates[1].toFixed(6)}, Lon: {modal.coordinates[0].toFixed(6)}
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
                                value={modal.name}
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
                                value={modal.address}
                                placeholder="Rue détectée automatiquement"
                                style={{
                                    width: "100%",
                                    padding: "10px",
                                    border: "1px solid #ddd",
                                    borderRadius: "4px",
                                    fontSize: "14px",
                                    color: "#2E2E2E",
                                    backgroundColor: modal.address ? "white" : "#f8f9fa",
                                    boxSizing: "border-box",
                                    fontStyle: modal.address ? "normal" : "italic"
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
                                value={modal.comment}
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

                        <div style={{
                            display: "flex",
                            gap: "12px",
                            justifyContent: "flex-end"
                        }}>
                            <button
                                //onClick={}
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
                            <input type="hidden" name="poiId" value={modal.poiId || ""} />
                            <button name="intent" value="save">
                                {modal.poiId ? "Enregistrer" : "Créer le point d'intérêt"}
                            </button>
                        </div>
                    </Form>
                </div>
            </div>
        </div>
    );
}
