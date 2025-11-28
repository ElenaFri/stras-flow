import { Form, useSearchParams, useLoaderData } from "react-router";
import type { FrontendEquipmentType } from "./types";

export function EquipmentModal() {
    const [searchParams, setSearchParams] = useSearchParams();
    const { equipmentTypes: rawTypes, pois } = useLoaderData() as any;
    
    const isOpen = searchParams.get("modal") === "equipment";
    if (!isOpen) return null;

    const equipmentTypes: FrontendEquipmentType[] = rawTypes.map((t: any) => ({
        value: t.name.toLowerCase().replace(/\s+/g, '_').replace(/['éèê]/g, 'e'),
        label: t.name,
        backendId: t.id,
        backendName: t.name
    }));

    const poiId = searchParams.get("poiId");
    const currentPOI = poiId ? pois.find((p: any) => p.id === parseInt(poiId)) : null;
    const poiName = currentPOI?.name || "";
    
    const type = searchParams.get("eqType") || equipmentTypes[0]?.value || "";
    const quantity = parseInt(searchParams.get("eqQty") || "1");
    const coordinates: [number, number] = currentPOI ? [currentPOI.lon, currentPOI.lat] : [0, 0];

    const handleUpdate = (field: string, value: string) => {
        const params = new URLSearchParams(searchParams);
        params.set(field, value);
        setSearchParams(params);
    };

    const handleCancel = () => {
        const params = new URLSearchParams(searchParams);
        params.delete("modal");
        params.delete("poiId");
        params.delete("eqType");
        params.delete("eqQty");
        setSearchParams(params);
    };

    const handleDelete = () => {
        if (confirm(`Supprimer le point d'intérêt "${poiName}" et tous ses équipements ?`)) {
            const form = document.createElement('form');
            form.method = 'POST';
            form.action = '/map';
            const intentInput = document.createElement('input');
            intentInput.name = 'intent';
            intentInput.value = 'delete-poi';
            form.appendChild(intentInput);
            const poiIdInput = document.createElement('input');
            poiIdInput.name = 'poiId';
            poiIdInput.value = poiId || '';
            form.appendChild(poiIdInput);
            document.body.appendChild(form);
            form.submit();
        }
    };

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
                            transition: "background 0.2s",
                            flexShrink: 0
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = "rgba(46, 46, 46, 0.1)"}
                        onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                    >
                        ×
                    </button>
                </div>

                {/* Contenu du modal */}
                <div style={{ padding: "24px" }}>

                    {/* Champ coordonnées (affichage seulement) */}
                    <div style={{ marginBottom: "16px" }}>
                        <label style={{
                            display: "block",
                            marginBottom: "8px",
                            fontWeight: "bold",
                            color: "#2E2E2E"
                        }}>
                            Coordonnées de l'équipement :
                        </label>
                        <div style={{
                            width: "100%",
                            padding: "12px",
                            border: "1px solid #e9ecef",
                            borderRadius: "4px",
                            backgroundColor: "#f8f9fa",
                            boxSizing: "border-box"
                        }}>
                            <div style={{
                                fontSize: "14px",
                                color: "#495057",
                                fontFamily: "monospace"
                            }}>
                                Lat: {coordinates[1].toFixed(6)}, Lon: {coordinates[0].toFixed(6)}
                            </div>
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
                            name="type"
                            value={type}
                            onChange={(e) => handleUpdate("eqType", e.target.value)}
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
                            name="quantity"
                            min="1"
                            max="999"
                            value={quantity}
                            onChange={(e) => handleUpdate("eqQty", e.target.value)}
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

                    <Form method="POST">
                        <input type="hidden" name="intent" value="create-equipment" />
                        <input type="hidden" name="typeId" value={equipmentTypes.find(t => t.value === type)?.backendId || ""} />
                        <input type="hidden" name="poiId" value={poiId || ""} />
                        <input type="hidden" name="quantity" value={quantity} />
                        <input type="hidden" name="lat" value={coordinates[1]} />
                        <input type="hidden" name="lon" value={coordinates[0]} />
                        
                        <div style={{
                            display: "flex",
                            gap: "12px",
                            justifyContent: "space-between",
                            alignItems: "center"
                        }}>
                            {currentPOI && (
                                <button
                                    type="button"
                                    onClick={handleDelete}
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
                                    type="submit"
                                    disabled={!type || !coordinates}
                                    style={{
                                        padding: "10px 20px",
                                        border: "none",
                                        background: (type && coordinates) ? "#8A33A6" : "#ccc",
                                        color: "white",
                                        borderRadius: "4px",
                                        cursor: (type && coordinates) ? "pointer" : "not-allowed",
                                        fontSize: "14px",
                                        fontWeight: "bold"
                                    }}
                                >
                                    Sauvegarder
                                </button>
                            </div>
                        </div>
                    </Form>
                </div>
            </div>
        </div>
    );
}
