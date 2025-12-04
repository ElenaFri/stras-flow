import { useState } from "react";
import { API_BASE_URL } from "~/components/map/constants";

interface User {
    id: number;
    firstName: string;
    lastName: string;
    phone?: string;
    address?: string;
}

interface MemberCardProps {
    user: User;
    teamId: number;
    isEditing: boolean;
    onStartEdit: () => void;
    onCancelEdit: () => void;
    onRemove: (teamId: number, userId: number) => void;
}

export function MemberCard({ user, teamId, isEditing, onStartEdit, onCancelEdit, onRemove }: MemberCardProps) {
    const [isHovered, setIsHovered] = useState(false);
    const [editingField, setEditingField] = useState<string | null>(null);
    const [editValue, setEditValue] = useState("");

    const startEditing = (field: string, currentValue: string) => {
        if (!isEditing) return; // Ne permet l'édition que si le mode édition est activé
        setEditingField(field);
        setEditValue(currentValue || "");
    };

    const saveField = async () => {
        if (!editingField) return;

        try {
            const updateData: Partial<User> = {
                [editingField]: editValue
            };

            const response = await fetch(`${API_BASE_URL}/users/${user.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(updateData)
            });

            if (response.ok) {
                window.location.href = `/staff?expanded=${teamId}`;
            }
        } catch (error) {
            console.error('Erreur lors de la modification:', error);
        }
        setEditingField(null);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            saveField();
        } else if (e.key === 'Escape') {
            setEditingField(null);
            setEditValue("");
            onCancelEdit();
        }
    };

    return (
        <div
            style={{
                position: "relative",
                padding: "1rem",
                backgroundColor: "#f9f9f9",
                borderRadius: "4px",
                border: "1px solid #e0e0e0"
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Nom complet */}
            {editingField === 'name' ? (
                <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={saveField}
                    autoFocus
                    style={{
                        width: "100%",
                        padding: "0.25rem 0.5rem",
                        border: "2px solid #C997EA",
                        borderRadius: "4px",
                        fontSize: "0.9rem",
                        fontWeight: "500",
                        marginBottom: "0.5rem"
                    }}
                />
            ) : (
                <div 
                    onClick={() => startEditing('name', `${user.lastName} ${user.firstName}`)}
                    style={{
                        fontWeight: "500",
                        marginBottom: "0.5rem",
                        color: "#000",
                        cursor: "text",
                        padding: "0.25rem",
                        borderRadius: "4px",
                        transition: "background-color 0.2s"
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "rgba(201, 151, 234, 0.1)"}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                >
                    {user.lastName.toUpperCase()} {user.firstName}
                </div>
            )}

            {/* Téléphone */}
            {editingField === 'phone' ? (
                <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={saveField}
                    autoFocus
                    style={{
                        width: "100%",
                        padding: "0.25rem 0.5rem",
                        border: "2px solid #C997EA",
                        borderRadius: "4px",
                        fontSize: "0.85rem",
                        marginBottom: "0.25rem"
                    }}
                />
            ) : (
                <div 
                    onClick={() => startEditing('phone', user.phone || '')}
                    style={{
                        fontSize: "0.85rem",
                        color: user.phone ? "#666" : "#999",
                        marginBottom: "0.25rem",
                        cursor: "text",
                        padding: "0.25rem",
                        borderRadius: "4px",
                        transition: "background-color 0.2s"
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "rgba(201, 151, 234, 0.1)"}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                >
                    📞 {user.phone || "Cliquer pour ajouter"}
                </div>
            )}

            {/* Adresse */}
            {editingField === 'address' ? (
                <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={saveField}
                    autoFocus
                    style={{
                        width: "100%",
                        padding: "0.25rem 0.5rem",
                        border: "2px solid #C997EA",
                        borderRadius: "4px",
                        fontSize: "0.85rem"
                    }}
                />
            ) : (
                <div 
                    onClick={() => startEditing('address', user.address || '')}
                    style={{
                        fontSize: "0.85rem",
                        color: user.address ? "#666" : "#999",
                        cursor: "text",
                        padding: "0.25rem",
                        borderRadius: "4px",
                        transition: "background-color 0.2s"
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "rgba(201, 151, 234, 0.1)"}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                >
                    📍 {user.address || "Cliquer pour ajouter"}
                </div>
            )}

            {/* Boutons de modification et suppression au survol */}
            {isHovered && !editingField && (
                <>
                    <button
                        onClick={isEditing ? onCancelEdit : onStartEdit}
                        style={{
                            position: "absolute",
                            top: "0.5rem",
                            right: "3rem",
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
                            e.currentTarget.style.backgroundColor = "rgba(0, 123, 255, 0.2)";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = "rgba(0, 0, 0, 0.1)";
                        }}
                        title={isEditing ? "Annuler l'édition" : "Modifier"}
                    >
                        {isEditing ? "✓" : "✏️"}
                    </button>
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
                </>
            )}
        </div>
    );
}
