import React from "react";
import { Timeline } from "~/components/Timeline";
import { MemberCard } from "./MemberCard";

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
    projects: Array<{
        id: number;
        name: string;
        date: string;
    }>;
}

interface TeamCardProps {
    team: Team;
    isExpanded: boolean;
    onToggle: (teamId: number) => void;
    onAddMembers: (teamId: number) => void;
    onRemoveMember: (teamId: number, userId: number) => void;
}

export function TeamCard({
    team,
    isExpanded,
    onToggle,
    onAddMembers,
    onRemoveMember
}: TeamCardProps) {
    const [editingUserId, setEditingUserId] = React.useState<number | null>(null);
    return (
        <div
            style={{
                backgroundColor: "white",
                borderRadius: "8px",
                marginBottom: "1.5rem",
                overflow: "hidden",
                boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
            }}
        >
            {/* En-tête de l'équipe */}
            <div
                onClick={() => onToggle(team.id)}
                style={{
                    padding: "1.5rem",
                    backgroundColor: isExpanded ? "#C997EA" : "white",
                    color: isExpanded ? "white" : "#333",
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    transition: "background-color 0.2s"
                }}
                onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = isExpanded ? "#B887DA" : "#f0f0f0";
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = isExpanded ? "#C997EA" : "white";
                }}
            >
                <div>
                    <h2 style={{
                        fontSize: "1.3rem",
                        fontWeight: "600",
                        margin: 0,
                        marginBottom: "0.25rem"
                    }}>
                        Équipe {team.number} - {team.name}
                    </h2>
                    <div style={{
                        fontSize: "0.9rem",
                        opacity: 0.9
                    }}>
                        {team.users.length} membre{team.users.length > 1 ? "s" : ""}
                    </div>
                </div>
                <span style={{
                    fontSize: "1.5rem",
                    transition: "transform 0.3s",
                    transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)"
                }}>
                    ▼
                </span>
            </div>

            {/* Contenu développable */}
            {isExpanded && (
                <div style={{ padding: "1.5rem" }}>
                    {/* Frise temporelle */}
                    {team.projects && team.projects.length > 0 && (
                        <div style={{ marginBottom: "2rem" }}>
                            <h3 style={{
                                fontSize: "1.1rem",
                                fontWeight: "600",
                                marginBottom: "1rem",
                                color: "#8A33A6"
                            }}>
                                Projets assignés
                            </h3>
                            <Timeline projects={team.projects} />
                        </div>
                    )}

                    {/* Liste des membres */}
                    <h3 style={{
                        fontSize: "1.1rem",
                        fontWeight: "600",
                        marginBottom: "1rem",
                        color: "#8A33A6"
                    }}>
                        Membres
                    </h3>
                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
                        gap: "1rem"
                    }}>
                        {[...team.users].sort((a, b) => a.lastName.localeCompare(b.lastName)).map((user) => (
                            <MemberCard
                                key={user.id}
                                user={user}
                                teamId={team.id}
                                isEditing={editingUserId === user.id}
                                onStartEdit={() => setEditingUserId(user.id)}
                                onCancelEdit={() => setEditingUserId(null)}
                                onRemove={onRemoveMember}
                            />
                        ))}
                    </div>
                    
                    {/* Bouton Ajouter des agents */}
                    <div style={{ marginTop: "1.5rem", textAlign: "right" }}>
                        <button
                            onClick={() => onAddMembers(team.id)}
                            style={{
                                backgroundColor: "#C997EA",
                                color: "white",
                                padding: "0.5rem 1rem",
                                borderRadius: "4px",
                                border: "none",
                                cursor: "pointer",
                                fontWeight: "500",
                                fontSize: "0.9rem"
                            }}
                        >
                            Ajouter des agents
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
