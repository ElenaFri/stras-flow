import { useSearchParams } from "react-router";

export function PlacementModeButton() {
    const [searchParams, setSearchParams] = useSearchParams();
    const isPlacementMode = searchParams.get("mode") === "placement";

    const handleToggle = () => {
        const params = new URLSearchParams(searchParams);
        if (isPlacementMode) params.delete("mode");
        else params.set("mode", "placement");
        setSearchParams(params);
    };

    return (
        <div
            style={{
                position: "absolute",
                top: "10px",
                right: "10px",
                zIndex: 2000,
                pointerEvents: "auto"
            }}
        >
            <button
                onClick={handleToggle}
                style={{
                    padding: "10px",
                    background: "#D8B51E",
                    color: "#2E2E2E",
                    border: "none",
                    borderRadius: "50%",
                    cursor: "pointer",
                    fontSize: "36px",
                    fontWeight: "normal",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "60px",
                    height: "60px",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
                    transition: "all 0.3s ease",
                    transform: isPlacementMode ? "rotate(45deg)" : "rotate(0deg)"
                }}
                title={isPlacementMode ? "Désactiver le mode placement" : "Activer le mode placement"}
            >
                ➕
            </button>
        </div>
    );
}
