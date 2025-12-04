import React from "react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/staffAddMemberToTeam.$teamId";
import { API_BASE_URL } from "~/components/map/constants";

interface User {
    id: number;
    firstName: string;
    lastName: string;
    phone?: string;
    address?: string;
}

interface Team {
    id: number;
    number: number;
    name: string;
    users: User[];
}

export async function loader({ params }: Route.LoaderArgs) {
    const { teamId } = params;
    
    const [teamResponse, usersResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/teams/${teamId}`),
        fetch(`${API_BASE_URL}/users`)
    ]);
    
    if (!teamResponse.ok || !usersResponse.ok) {
        throw new Error("Erreur lors du chargement des données");
    }
    
    const team: Team = await teamResponse.json();
    const allUsers: User[] = await usersResponse.json();
    
    // Filtrer les utilisateurs qui ne sont pas déjà dans l'équipe
    const teamUserIds = team.users.map(u => u.id);
    const availableUsers = allUsers.filter(u => !teamUserIds.includes(u.id));
    
    return { team, availableUsers };
}

export async function action({ request, params }: Route.ActionArgs) {
    const { teamId } = params;
    const formData = await request.formData();
    const userIds = formData.getAll("userIds");
    
    if (userIds.length === 0) {
        return { error: "Veuillez sélectionner au moins un utilisateur" };
    }
    
    try {
        // Ajouter chaque utilisateur séquentiellement
        for (const userId of userIds) {
            const response = await fetch(`${API_BASE_URL}/teams/${teamId}/members`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: Number(userId) })
            });
            
            if (!response.ok) {
                throw new Error("Erreur lors de l'ajout d'un agent");
            }
        }
        
        return { success: true };
    } catch (error) {
        return { error: "Erreur lors de l'ajout des agents" };
    }
}

export default function AddMemberModal({ loaderData, actionData, params }: Route.ComponentProps) {
    const navigate = useNavigate();
    const { team, availableUsers } = loaderData;
    const [selectedUserIds, setSelectedUserIds] = React.useState<Set<number>>(new Set());
    
    // Rediriger si l'ajout a réussi en préservant l'équipe dépliée
    if (actionData?.success) {
        navigate(`/staff?expanded=${params.teamId}`);
        return null;
    }
    
    const toggleUser = (userId: number) => {
        setSelectedUserIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(userId)) {
                newSet.delete(userId);
            } else {
                newSet.add(userId);
            }
            return newSet;
        });
    };
    
    return (
        <div
            style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(0, 0, 0, 0.5)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1000
            }}
            onClick={() => navigate(`/staff?expanded=${team.id}`)}
        >
            <div
                style={{
                    backgroundColor: "white",
                    padding: "2rem",
                    borderRadius: "8px",
                    maxWidth: "500px",
                    width: "90%",
                    maxHeight: "80vh",
                    overflow: "auto"
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <h2 style={{
                    fontSize: "1.5rem",
                    fontWeight: "600",
                    marginBottom: "1rem",
                    color: "#8A33A6"
                }}>
                    Ajouter des agents à {team.name}
                </h2>
                
                {actionData?.error && (
                    <div style={{
                        padding: "0.75rem",
                        marginBottom: "1rem",
                        backgroundColor: "#fee",
                        color: "#c00",
                        borderRadius: "4px"
                    }}>
                        {actionData.error}
                    </div>
                )}
                
                {availableUsers.length === 0 ? (
                    <p style={{ color: "#666" }}>Aucun agent disponible</p>
                ) : (
                    <form method="post">
                        <div style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.5rem",
                            marginBottom: "1.5rem"
                        }}>
                            {availableUsers.sort((a, b) => a.lastName.localeCompare(b.lastName)).map((user) => {
                                const isSelected = selectedUserIds.has(user.id);
                                return (
                                    <label
                                        key={user.id}
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            padding: "0.75rem",
                                            backgroundColor: isSelected ? "#f0e6f6" : "#f9f9f9",
                                            borderRadius: "4px",
                                            cursor: "pointer",
                                            border: isSelected ? "2px solid #C997EA" : "1px solid #e0e0e0"
                                        }}
                                    >
                                        <input
                                            type="checkbox"
                                            name="userIds"
                                            value={user.id}
                                            checked={isSelected}
                                            onChange={() => toggleUser(user.id)}
                                            style={{ marginRight: "0.75rem" }}
                                        />
                                        <div>
                                            <div style={{ fontWeight: "500", color: "#000" }}>
                                                {user.lastName.toUpperCase()} {user.firstName}
                                            </div>
                                            {user.phone && (
                                                <div style={{ fontSize: "0.85rem", color: "#666" }}>
                                                    {user.phone}
                                                </div>
                                            )}
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                        
                        <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
                            <button
                                type="button"
                                onClick={() => navigate(`/staff?expanded=${team.id}`)}
                                style={{
                                    padding: "0.5rem 1rem",
                                    borderRadius: "4px",
                                    border: "none",
                                    backgroundColor: "#D9D9D9",
                                    color: "#000",
                                    cursor: "pointer",
                                    fontWeight: "500"
                                }}
                            >
                                Annuler
                            </button>
                            <button
                                type="submit"
                                disabled={selectedUserIds.size === 0}
                                style={{
                                    padding: "0.5rem 1rem",
                                    borderRadius: "4px",
                                    border: "none",
                                    backgroundColor: selectedUserIds.size > 0 ? "#8A33A6" : "#ddd",
                                    color: "#000",
                                    cursor: selectedUserIds.size > 0 ? "pointer" : "not-allowed",
                                    fontWeight: "500"
                                }}
                            >
                                Ajouter
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
