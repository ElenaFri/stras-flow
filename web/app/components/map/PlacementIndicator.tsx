interface PlacementIndicatorProps {
    isWaitingForCoordinates: boolean;
}

export function PlacementIndicator({ isWaitingForCoordinates }: PlacementIndicatorProps) {
    return (
        <div style={{
            position: "absolute",
            bottom: "20px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "#D8B51E",
            color: "black",
            padding: "10px 20px",
            borderRadius: "20px",
            boxShadow: "0 2px 10px rgba(0,0,0,0.3)",
            zIndex: 2000,
            fontSize: "14px",
            fontWeight: "bold"
        }}>
            {isWaitingForCoordinates
                ? "Cliquez sur la carte pour placer l'équipement"
                : "Cliquez sur la carte pour créer un point d'intérêt"}
        </div>
    );
}
