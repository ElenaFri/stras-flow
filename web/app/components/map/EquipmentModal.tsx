import type { EquipmentModal as EquipmentModalState, FrontendEquipmentType } from "./types";

interface EquipmentModalProps {
    modal: EquipmentModalState;
    equipmentTypes: FrontendEquipmentType[];
    poiName: string;
    onUpdate: (updater: (prev: EquipmentModalState) => EquipmentModalState) => void;
    onSubmit: () => void;
    onCancel: () => void;
    onRequestCoordinates: () => void;
}

export function EquipmentModal({ modal, equipmentTypes, poiName, onUpdate, onSubmit, onCancel, onRequestCoordinates }: EquipmentModalProps) {
    if (!modal.isOpen || modal.isWaitingForCoordinates) return null;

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
                    margin: "0 0 8px 0",
                    color: "#2E2E2E",
                    fontSize: "20px",
                    textAlign: "center"
                }}>
                    Ajouter un équipement
                </h2>
                <p style={{
                    margin: "0 0 20px 0",
                    color: "#666",
                    fontSize: "14px",
                    textAlign: "center"
                }}>
                    au point d'intérêt : <strong>{poiName}</strong>
                </p>

                {/* Champ coordonnées cliquable */}
                <div style={{ marginBottom: "16px" }}>
                    <label style={{
                        display: "block",
                        marginBottom: "8px",
                        fontWeight: "bold",
                        color: "#2E2E2E"
                    }}>
                        Coordonnées de l'équipement :
                    </label>
                    <div
                        onClick={onRequestCoordinates}
                        style={{
                            width: "100%",
                            padding: "12px",
                            border: modal.coordinates ? "1px solid #e9ecef" : "2px dashed #8A33A6",
                            borderRadius: "4px",
                            backgroundColor: modal.coordinates ? "#f8f9fa" : "#f3e8f9",
                            cursor: "pointer",
                            transition: "all 0.2s ease",
                            boxSizing: "border-box"
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = modal.coordinates ? "#e9ecef" : "#e8d4f5";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = modal.coordinates ? "#f8f9fa" : "#f3e8f9";
                        }}
                    >
                        {modal.coordinates ? (
                            <div>
                                <div style={{
                                    fontSize: "14px",
                                    color: "#495057",
                                    fontFamily: "monospace",
                                    marginBottom: "4px"
                                }}>
                                    Lat: {modal.coordinates[1].toFixed(6)}, Lon: {modal.coordinates[0].toFixed(6)}
                                </div>
                                <div style={{
                                    fontSize: "12px",
                                    color: "#8A33A6",
                                    fontStyle: "italic"
                                }}>
                                    📍c Cliquez pour modifier
                                </div>
                            </div>
                        ) : (
                            <div style={{
                                fontSize: "14px",
                                color: "#8A33A6",
                                textAlign: "center",
                                fontWeight: "bold"
                            }}>
                                📍 Cliquez pour définir les coordonnées sur la carte
                            </div>
                        )}
                    </div>
                </div>

                <div style={{ marginBottom: "16px" }}>
                    <label style={{
                        display: "block",
                        marginBottom: "8px",
                        fontWeight: "bold",
                        color: "#2E2E2E"
                    }}>
                        Type d'équipement :
                    </label>
                    <select
                        value={modal.type}
                        onChange={(e) => onUpdate(prev => ({ ...prev, type: e.target.value }))}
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
                        disabled={equipmentTypes.length === 0}
                    >
                        {equipmentTypes.length === 0 && (
                            <option value="">Chargement...</option>
                        )}
                        {equipmentTypes.map(type => (
                            <option key={type.value} value={type.value}>
                                {type.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div style={{ marginBottom: "24px" }}>
                    <label style={{
                        display: "block",
                        marginBottom: "8px",
                        fontWeight: "bold",
                        color: "#2E2E2E"
                    }}>
                        Quantité :
                    </label>
                    <input
                        type="number"
                        min="1"
                        max="999"
                        value={modal.quantity}
                        onChange={(e) => onUpdate(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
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
                        disabled={!modal.type || !modal.coordinates}
                        style={{
                            padding: "10px 20px",
                            border: "none",
                            background: (modal.type && modal.coordinates) ? "#8A33A6" : "#ccc",
                            color: "white",
                            borderRadius: "4px",
                            cursor: (modal.type && modal.coordinates) ? "pointer" : "not-allowed",
                            fontSize: "14px",
                            fontWeight: "bold"
                        }}
                    >
                        Sauvegarder
                    </button>
                </div>
            </div>
        </div>
    );
}
