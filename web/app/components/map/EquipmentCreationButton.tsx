import { useNavigate, useSearchParams } from "react-router";

export function EquipmentCreationButton() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const eventId = searchParams.get("eventId");
    const isEquipmentModalOpen = searchParams.get("modal") === "equipment";

    // Ne pas afficher le bouton si aucun événement n'est sélectionné
    if (!eventId) {
        return null;
    }

    const handleClick = () => {
        navigate(`/map/equipment?${searchParams}`);
    };

    return (
        <div
            style={{
                position: "absolute",
                bottom: "80px",
                left: "calc(50% - 105px)",
                zIndex: 2000,
                pointerEvents: "auto",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
            }}
        >
            <button
                onClick={handleClick}
                title={isEquipmentModalOpen ? "Fermer la création d'équipement" : "Créer un nouvel équipement"}
                style={{
                    padding: "10px",
                    background: isEquipmentModalOpen ? "#7c3aed" : "#8A33A6",
                    color: "white",
                    border: "none",
                    borderRadius: "50%",
                    cursor: "pointer",
                    fontSize: "24px",
                    fontWeight: "normal",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "60px",
                    height: "60px",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
                    transition: "all 0.3s ease",
                }}
            >
                🛡️
            </button>
        </div>
    );
}
