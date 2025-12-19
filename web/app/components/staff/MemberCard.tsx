import { useState } from "react";

interface User {
    id: number;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: string;
    address?: string;
}

interface MemberCardProps {
    user: User;
    teamId: number;
    onRemove: (teamId: number, userId: number) => void;
}

export function MemberCard({ user, teamId, onRemove }: MemberCardProps) {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <div
            style={{
                position: "relative",
                padding: "0.75rem",
                backgroundColor: "#f9f9f9",
                borderRadius: "4px",
                border: "1px solid #e0e0e0"
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Nom complet */}
            <div 
                style={{
                    fontWeight: "500",
                    marginBottom: "0.35rem",
                    color: "#000",
                    padding: "0.15rem"
                }}
            >
                {user.lastName.toUpperCase()} {user.firstName}
            </div>

            {/* Email */}
            <div 
                style={{
                    fontSize: "0.85rem",
                    color: user.email ? "#666" : "#999",
                    marginBottom: "0.2rem",
                    padding: "0.15rem"
                }}
            >
                ✉️ {user.email || "Non renseigné"}
            </div>

            {/* Téléphone */}
            <div 
                style={{
                    fontSize: "0.85rem",
                    color: user.phone ? "#666" : "#999",
                    marginBottom: "0.2rem",
                    padding: "0.15rem"
                }}
            >
                📞 {user.phone || "Non renseigné"}
            </div>

            {/* Adresse */}
            <div 
                style={{
                    fontSize: "0.85rem",
                    color: user.address ? "#666" : "#999",
                    padding: "0.15rem"
                }}
            >
                📍 {user.address || "Non renseignée"}
            </div>

            {/* Bouton de suppression au survol */}
            {isHovered && (
                <button
                    onClick={() => onRemove(teamId, user.id)}
                    style={{
                        position: "absolute",
                        top: "0.5rem",
                        right: "0.5rem",
                        width: "32px",
                        height: "32px",
                        borderRadius: "50%",
                        border: "none",
                        backgroundColor: "rgba(0, 0, 0, 0.1)",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "1.2rem",
                        transition: "background-color 0.2s"
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "rgba(255, 0, 0, 0.2)";
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "rgba(0, 0, 0, 0.1)";
                    }}
                    title="Retirer de l'équipe"
                >
                    ✕
                </button>
            )}
        </div>
    );
}
