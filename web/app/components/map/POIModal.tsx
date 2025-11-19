import type { POIModal as POIModalState } from "./types";

interface POIModalProps {
    modal: POIModalState;
    onUpdate: (updater: (prev: POIModalState) => POIModalState) => void;
    onSubmit: () => void;
    onCancel: () => void;
}

export function POIModal({ modal, onUpdate, onSubmit, onCancel }: POIModalProps) {
    if (!modal.isOpen) return null;

    return (
        <div style={{
            position: "absolute",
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
                background: "white",
                borderRadius: "8px",
                padding: "24px",
                minWidth: "400px",
                maxWidth: "90%",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)"
            }}>
                <h2 style={{
                    margin: "0 0 20px 0",
                    color: "#2E2E2E",
                    fontSize: "20px",
                    textAlign: "center"
                }}>
                    Créer un point d'intérêt
                </h2>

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
                        value={modal.name}
                        onChange={(e) => onUpdate(prev => ({ ...prev, name: e.target.value }))}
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
                        value={modal.address}
                        onChange={(e) => onUpdate(prev => ({ ...prev, address: e.target.value }))}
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
                        value={modal.comment || ""}
                        onChange={(e) => onUpdate(prev => ({ ...prev, comment: e.target.value }))}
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
                        onClick={onCancel}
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
                        onClick={onSubmit}
                        disabled={!modal.name.trim()}
                        style={{
                            padding: "10px 20px",
                            border: "none",
                            background: modal.name.trim() ? "#8A33A6" : "#ccc",
                            color: "white",
                            borderRadius: "4px",
                            cursor: modal.name.trim() ? "pointer" : "not-allowed",
                            fontSize: "14px",
                            fontWeight: "bold"
                        }}
                    >
                        Créer le point d'intérêt
                    </button>
                </div>
            </div>
        </div>
    );
}
