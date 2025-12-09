import { useSearchParams } from "react-router";

export function ConfirmationPopup() {
    const [searchParams, setSearchParams] = useSearchParams();
    const isOpen = searchParams.get("modal") === "confirm";
    
    if (!isOpen) return null;

    const handleAddAnother = () => {
        const params = new URLSearchParams(searchParams);
        params.set("modal", "equipment");
        setSearchParams(params);
    };

    const handleFinish = () => {
        const params = new URLSearchParams(searchParams);
        params.delete("modal");
        params.delete("poiId");
        params.delete("eqType");
        params.delete("eqQty");
        setSearchParams(params);
    };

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
            zIndex: 3500
        }}>
            <div style={{
                background: "white",
                borderRadius: "8px",
                padding: "24px",
                minWidth: "350px",
                maxWidth: "90%",
                boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
                textAlign: "center"
            }}>
                <div style={{
                    fontSize: "48px",
                    marginBottom: "16px"
                }}>
                    ✅
                </div>
                <h2 style={{
                    margin: "0 0 12px 0",
                    color: "#2E2E2E",
                    fontSize: "20px"
                }}>
                    Équipement enregistré !
                </h2>
                <p style={{
                    margin: "0 0 24px 0",
                    color: "#666",
                    fontSize: "14px"
                }}>
                    Que souhaitez-vous faire ?
                </p>

                <div style={{
                    display: "flex",
                    gap: "12px",
                    justifyContent: "center"
                }}>
                    <button
                        onClick={handleAddAnother}
                        style={{
                            padding: "12px 24px",
                            border: "1px solid #8A33A6",
                            background: "white",
                            color: "#8A33A6",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "14px",
                            fontWeight: "bold",
                            flex: 1
                        }}
                    >
                        Ajouter un autre
                    </button>
                    <button
                        onClick={handleFinish}
                        style={{
                            padding: "12px 24px",
                            border: "none",
                            background: "#8A33A6",
                            color: "white",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "14px",
                            fontWeight: "bold",
                            flex: 1
                        }}
                    >
                        Terminer
                    </button>
                </div>
            </div>
        </div>
    );
}
