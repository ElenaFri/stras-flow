import { Form, useSearchParams } from "react-router";

export function POIModal() {
    const [searchParams, setSearchParams] = useSearchParams();
    const isOpen = searchParams.get("modal") === "poi";
    
    if (!isOpen) return null;

    const coordinates: [number, number] = [
        parseFloat(searchParams.get("poiLon") || "0"),
        parseFloat(searchParams.get("poiLat") || "0")
    ];
    const name = searchParams.get("poiName") || "";
    const address = searchParams.get("poiAddress") || "";
    const comment = searchParams.get("poiComment") || "";

    const handleUpdate = (field: string, value: string) => {
        const params = new URLSearchParams(searchParams);
        params.set(field, value);
        setSearchParams(params);
    };

    const handleCancel = () => {
        const params = new URLSearchParams(searchParams);
        params.delete("modal");
        params.delete("poiLat");
        params.delete("poiLon");
        params.delete("poiName");
        params.delete("poiAddress");
        params.delete("poiComment");
        setSearchParams(params);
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

                    {/* Affichage des coordonnées */}
                    {coordinates && (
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
                                Lat: {coordinates[1].toFixed(6)}, Lon: {coordinates[0].toFixed(6)}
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
                            onChange={(e) => handleUpdate("poiName", e.target.value)}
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
                            onChange={(e) => handleUpdate("poiAddress", e.target.value)}
                            placeholder="Rue détectée automatiquement"
                            style={{
                                width: "100%",
                                padding: "10px",
                                border: "1px solid #ddd",
                                borderRadius: "4px",
                                fontSize: "14px",
                                color: "#2E2E2E",
                                backgroundColor: address ? "white" : "#f8f9fa",
                                boxSizing: "border-box",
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
                            onChange={(e) => handleUpdate("poiComment", e.target.value)}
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

                    <Form method="POST">
                        <input type="hidden" name="intent" value="create-poi" />
                        <input type="hidden" name="lat" value={coordinates[1]} />
                        <input type="hidden" name="lon" value={coordinates[0]} />
                        <input type="hidden" name="name" value={name} />
                        <input type="hidden" name="address" value={address} />
                        <input type="hidden" name="comment" value={comment} />
                        
                        <div style={{
                            display: "flex",
                            gap: "12px",
                            justifyContent: "flex-end"
                        }}>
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
                                disabled={!name.trim()}
                                style={{
                                    padding: "10px 20px",
                                    border: "none",
                                    background: name.trim() ? "#8A33A6" : "#ccc",
                                    color: "white",
                                    borderRadius: "4px",
                                    cursor: name.trim() ? "pointer" : "not-allowed",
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
