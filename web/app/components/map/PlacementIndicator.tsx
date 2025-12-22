import { useEffect, useState } from "react";

interface PlacementIndicatorProps {
    isWaitingForCoordinates: boolean;
    message?: string;
    type?: "info" | "success";
}

export function PlacementIndicator({ isWaitingForCoordinates, message, type = "info" }: PlacementIndicatorProps) {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        setIsVisible(true);
    }, []);

    const defaultMessage = isWaitingForCoordinates
        ? "Cliquez sur la carte pour placer l'équipement"
        : "Cliquez sur la carte pour créer un point à sécuriser";

    const backgroundColor = type === "success" ? "#4CAF50" : "#D8B51E";

    return (
        <div style={{
            position: "absolute",
            bottom: "20px",
            left: "50%",
            transform: `translateX(-50%) translateY(${isVisible ? "0" : "20px"})`,
            background: backgroundColor,
            color: type === "success" ? "white" : "black",
            padding: type === "success" ? "8px 16px" : "10px 20px",
            borderRadius: "20px",
            boxShadow: type === "success" ? "0 2px 8px rgba(0,0,0,0.2)" : "0 2px 10px rgba(0,0,0,0.3)",
            zIndex: 2000,
            fontSize: type === "success" ? "13px" : "14px",
            fontWeight: type === "success" ? "500" : "bold",
            opacity: isVisible ? 1 : 0,
            transition: "all 0.3s ease",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "4px"
        }}>
            <div>{message || defaultMessage}</div>
            {type === "info" && (
                <div style={{ fontSize: "11px", fontWeight: "normal", opacity: 0.8 }}>
                    Appuyez sur Échap pour annuler
                </div>
            )}
        </div>
    );
}
