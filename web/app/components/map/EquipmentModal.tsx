import type { EquipmentModal as EquipmentModalState, FrontendEquipmentType } from "./types";

interface EquipmentModalProps {
    modal: EquipmentModalState;
    equipmentTypes: FrontendEquipmentType[];
    onUpdate: (updater: (prev: EquipmentModalState) => EquipmentModalState) => void;
    onSubmit: () => void;
    onCancel: () => void;
}

export function EquipmentModal({ modal, equipmentTypes, onUpdate, onSubmit, onCancel }: EquipmentModalProps) {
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
                    Placer un équipement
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
                        placeholder="Ex: Intersection Place Kleber"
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
                        disabled={!modal.name.trim()}
                        style={{
                            padding: "10px 20px",
                            border: "none",
                            background: modal.name.trim() ? "#C997EA" : "#ccc",
                            color: "white",
                            borderRadius: "4px",
                            cursor: modal.name.trim() ? "pointer" : "not-allowed",
                            fontSize: "14px",
                            fontWeight: "bold"
                        }}
                    >
                        Placer l'équipement
                    </button>
                </div>
            </div>
        </div>
    );
}
