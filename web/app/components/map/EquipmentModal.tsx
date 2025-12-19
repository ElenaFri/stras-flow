import { Form, useSearchParams, useLoaderData, useNavigate } from "react-router";
import { useState, useEffect } from "react";
import type { FrontendEquipmentType } from "./types";
import { DraggableModal } from '~/components/common/DraggableModal';

export function EquipmentModal() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { equipmentTypes: rawTypes, pois } = useLoaderData() as any;
    
    const isOpen = searchParams.get("modal") === "equipment";
    const poiId = searchParams.get("poiId");

    const equipmentTypes: FrontendEquipmentType[] = rawTypes.map((t: any) => ({
        value: t.name.toLowerCase().replace(/\s+/g, '_').replace(/['éèê]/g, 'e'),
        label: t.name,
        backendId: t.id,
        backendName: t.name
    }));

    const currentPOI = poiId ? pois.find((p: any) => p.id === parseInt(poiId)) : null;
    const poiName = currentPOI?.name || "";

    // État local pour les champs du formulaire
    const [type, setType] = useState(equipmentTypes[0]?.value || "");
    const [elements, setElements] = useState(1);
    const [elementLength, setElementLength] = useState<number | null>(null);

    // Réinitialiser le formulaire à la fermeture
    useEffect(() => {
        if (!isOpen) {
            setType(equipmentTypes[0]?.value || "");
            setElements(1);
            setElementLength(null);
        }
    }, [isOpen, equipmentTypes]);
    
    // Si le POI n'existe pas, ne pas afficher le modal (en attente de rechargement)
    if (!isOpen || (poiId && !currentPOI)) {
        return null;
    }

    const handleCancel = () => {
        const params = new URLSearchParams(searchParams);
        params.delete("modal");
        params.delete("poiId");
        navigate(`/map?${params}`);
    };

    const handleDelete = (e: React.FormEvent) => {
        if (!confirm(`Supprimer le point d'intérêt "${poiName}" et tous ses équipements ?`)) {
            e.preventDefault();
        }
    };

    return (
        <DraggableModal
            isOpen={isOpen}
            onClose={handleCancel}
            title="Ajouter un équipement"
            width="400px"
        >
            <div style={{
                fontSize: "13px",
                marginBottom: "16px",
                color: "#2E2E2E"
            }}>
                Point d'intérêt : <strong>{poiName}</strong>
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
                    name="type"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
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
                    {equipmentTypes.map(t => (
                        <option key={t.value} value={t.value}>
                            {t.label}
                        </option>
                    ))}
                </select>
            </div>

            <div style={{ marginBottom: "16px" }}>
                <label style={{
                    display: "block",
                    marginBottom: "8px",
                    fontWeight: "bold",
                    color: "#2E2E2E"
                }}>
                    Nombre d'éléments :
                </label>
                <input
                    type="number"
                    name="elements"
                    min="1"
                    max="999"
                    value={elements}
                    onChange={(e) => setElements(parseInt(e.target.value) || 1)}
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

            <div style={{ marginBottom: "24px" }}>
                <label style={{
                    display: "block",
                    marginBottom: "8px",
                    fontWeight: "bold",
                    color: "#2E2E2E"
                }}>
                    Longueur par élément (m) <small>(optionnel)</small> :
                </label>
                <input
                    type="number"
                    name="elementLength"
                    min="0"
                    step="0.1"
                    value={elementLength ?? ""}
                    onChange={(e) => setElementLength(e.target.value ? parseFloat(e.target.value) : null)}
                    placeholder="Ex: 2.5"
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
                justifyContent: "space-between",
                alignItems: "center"
            }}>
                {currentPOI && (
                    <Form method="POST" onSubmit={handleDelete}>
                        <input type="hidden" name="intent" value="delete-poi" />
                        <input type="hidden" name="poiId" value={poiId || ""} />
                        <button
                            type="submit"
                            style={{
                                padding: "10px 20px",
                                border: "none",
                                background: "#dc3545",
                                color: "white",
                                borderRadius: "4px",
                                cursor: "pointer",
                                fontSize: "14px",
                                fontWeight: "bold",
                                transition: "background 0.2s"
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = "#c82333"}
                            onMouseLeave={(e) => e.currentTarget.style.background = "#dc3545"}
                        >
                            🗑️ Supprimer le POI
                        </button>
                    </Form>
                )}
                <div style={{ display: "flex", gap: "12px", marginLeft: "auto" }}>
                    <button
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
                        type="button"
                        disabled={!type || elements < 1}
                        onClick={() => {
                            if (!type || elements < 1) return;
                            const params = new URLSearchParams(searchParams);
                            params.delete("modal");
                            params.set("mode", "equipmentPlacement");
                            params.set("eqType", equipmentTypes.find(t => t.value === type)?.backendId.toString() || "");
                            params.set("eqElements", elements.toString());
                            if (elementLength !== null) {
                                params.set("eqLength", elementLength.toString());
                            }
                            navigate(`/map?${params}`);
                        }}
                        style={{
                            padding: "10px 20px",
                            border: "none",
                            background: (type && elements >= 1) ? "#8A33A6" : "#ccc",
                            color: "white",
                            borderRadius: "4px",
                            cursor: (type && elements >= 1) ? "pointer" : "not-allowed",
                            fontSize: "14px",
                            fontWeight: "bold"
                        }}
                    >
                        Placer sur la carte
                    </button>
                </div>
            </div>
        </DraggableModal>
    );
}
