import { Form, useNavigate, useSearchParams, useParams, redirect, useOutletContext } from "react-router";
import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import { useState, useEffect } from "react";
import { API_BASE_URL } from "../components/map/constants";

export async function loader({ params }: LoaderFunctionArgs) {
    // Récupérer les données du parent (loader de /map)
    // On n'a pas besoin de refetch, les données sont déjà chargées par le parent
    return null;
}

export async function action({ request, params }: ActionFunctionArgs) {
    const url = new URL(request.url);
    const formData = await request.formData();
    const intent = formData.get("intent");
    const poiId = params.poiId;

    if (intent === "delete-poi") {
        if (!poiId || isNaN(Number(poiId))) {
            throw new Error("ID de POI invalide");
        }
        
        const response = await fetch(`${API_BASE_URL}/points/${poiId}`, {
            method: "DELETE"
        });
        
        if (!response.ok && response.status !== 404) {
            throw new Error("Erreur lors de la suppression du POI");
        }
        
        const searchParams = new URLSearchParams(url.searchParams);
        return redirect(`/map?${searchParams}`);
    }
    
    // Aucune action reconnue, rediriger vers la carte
    const searchParams = new URLSearchParams(url.searchParams);
    return redirect(`/map?${searchParams}`);
}

export default function EquipmentModal() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { poiId } = useParams();
    
    // Récupérer les données du contexte parent via Outlet
    const { equipmentTypes: rawTypes, pois } = useOutletContext<{ equipmentTypes: any[], pois: any[] }>();

    const equipmentTypes: any[] = rawTypes.map((t: any) => ({
        value: t.name.toLowerCase().replace(/\s+/g, '_').replace(/['éèê]/g, 'e'),
        label: t.name,
        backendId: t.id,
        backendName: t.name
    }));

    const currentPOI = poiId ? pois.find((p: any) => p.id === parseInt(poiId)) : null;
    const poiName = currentPOI?.name || "";

    // État local pour les champs du formulaire
    const [type, setType] = useState("");
    const [quantity, setQuantity] = useState(1);

    const handleCancel = () => {
        navigate("/map?" + searchParams.toString());
    };

    const handleDelete = (e: React.FormEvent) => {
        if (!confirm(`Supprimer le point d'intérêt "${poiName}" et tous ses équipements ?`)) {
            e.preventDefault();
        }
    };

    if (!poiId || !currentPOI) {
        return null;
    }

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
                {/* Barre de titre */}
                <div className="modal-header" style={{
                    background: "#C997EA",
                    padding: "16px 24px",
                    borderBottom: "1px solid #ddd",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start"
                }}>
                    <div>
                        <h2 style={{
                            margin: 0,
                            color: "#2E2E2E",
                            fontSize: "18px",
                            fontWeight: "600"
                        }}>
                            Ajouter un équipement
                        </h2>
                        <p style={{
                            margin: "4px 0 0 0",
                            color: "#2E2E2E",
                            fontSize: "13px"
                        }}>
                            Point d'intérêt : <strong>{poiName}</strong>
                        </p>
                    </div>
                    <button
                        onClick={handleCancel}
                        style={{
                            background: "transparent",
                            border: "none",
                            fontSize: "24px",
                            color: "#2E2E2E",
                            cursor: "pointer",
                            padding: "0",
                            width: "30px",
                            height: "30px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center"
                        }}
                    >
                        ×
                    </button>
                </div>

                {/* Contenu du modal */}
                <div style={{ padding: "24px" }}>

                    <div style={{ marginBottom: "16px" }}>
                        <label style={{
                            display: "block",
                            marginBottom: "8px",
                            fontWeight: "bold",
                            color: "#2E2E2E"
                        }}>
                            Type d'équipement * :
                        </label>
                        <select
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                            required
                            style={{
                                width: "100%",
                                padding: "10px",
                                border: "1px solid #ddd",
                                borderRadius: "4px",
                                fontSize: "14px",
                                color: "#2E2E2E",
                                backgroundColor: "white",
                                cursor: "pointer",
                                boxSizing: "border-box"
                            }}
                        >
                            <option value="">-- Sélectionner un type --</option>
                            {equipmentTypes.map((t: any) => (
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
                            Quantité * :
                        </label>
                        <input
                            type="number"
                            min="1"
                            max="10000"
                            value={quantity}
                            onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                            required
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
                                disabled={!type || quantity < 1}
                                onClick={() => {
                                    if (!type || quantity < 1) return;
                                    const selectedType = equipmentTypes.find(t => t.value === type);
                                    if (!selectedType) return;
                                    
                                    const params = new URLSearchParams(searchParams);
                                    params.set("mode", "equipmentPlacement");
                                    params.set("eqType", selectedType.backendId.toString());
                                    params.set("eqQty", quantity.toString());
                                    params.set("poiId", poiId || ""); // Ajouter le poiId
                                    navigate(`/map?${params}`);
                                }}
                                style={{
                                    padding: "10px 20px",
                                    border: "none",
                                    background: (type && quantity >= 1) ? "#8A33A6" : "#ccc",
                                    color: "white",
                                    borderRadius: "4px",
                                    cursor: (type && quantity >= 1) ? "pointer" : "not-allowed",
                                    fontSize: "14px",
                                    fontWeight: "bold"
                                }}
                            >
                                Placer sur la carte
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
