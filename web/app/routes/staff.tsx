import { useState, useEffect } from "react";
import { useLoaderData, redirect, useNavigate, Outlet, useSearchParams } from "react-router";
import type { Route } from "./+types/staff";
import { API_BASE_URL } from "~/components/map/constants";
import { SideMenu } from "~/components/map/SideMenu";
import { Timeline } from "~/components/Timeline";

// CSS pour l'effet de survol des bulles
const tooltipStyles = `
    .project-marker:hover .project-tooltip {
        opacity: 1 !important;
    }
`;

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

export function meta() {
    return [
        { title: "Personnel - Stras' Flow" },
        { name: "description", content: "Gestion du personnel et des équipes" },
    ];
}

export async function loader() {
    const response = await fetch(`${API_BASE_URL}/teams`);
    
    if (!response.ok) {
        throw new Error("Erreur lors du chargement des données");
    }
    
    const teams: Team[] = await response.json();
    
    return { teams };
}

export async function clientLoader({ serverLoader }: { serverLoader: () => Promise<any> }) {
    if (typeof window !== 'undefined' && sessionStorage.getItem('authenticated') !== 'true') {
        throw redirect("/");
    }
    return serverLoader();
}

export default function StaffPage({ loaderData }: Route.ComponentProps) {
    const { teams } = loaderData;
    const [searchParams, setSearchParams] = useSearchParams();
    const [expandedTeamId, setExpandedTeamId] = useState<number | null>(() => {
        const teamId = searchParams.get('expanded');
        return teamId ? Number(teamId) : null;
    });
    const [hoveredUserId, setHoveredUserId] = useState<number | null>(null);
    const navigate = useNavigate();
    
    useEffect(() => {
        const teamId = searchParams.get('expanded');
        if (teamId) {
            setExpandedTeamId(Number(teamId));
        }
    }, [searchParams]);

    const toggleTeam = (teamId: number) => {
        const newExpandedId = expandedTeamId === teamId ? null : teamId;
        setExpandedTeamId(newExpandedId);
        if (newExpandedId !== null) {
            setSearchParams({ expanded: String(newExpandedId) });
        } else {
            setSearchParams({});
        }
    };
    
    const handleRemoveMember = async (teamId: number, userId: number) => {
        if (!confirm("Êtes-vous sûr de vouloir retirer ce membre de l'équipe ?")) {
            return;
        }
        
        try {
            const response = await fetch(`${API_BASE_URL}/teams/${teamId}/members/${userId}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                window.location.href = `/staff?expanded=${teamId}`;
            }
        } catch (error) {
            console.error('Erreur lors de la suppression du membre:', error);
        }
    };

    return (
        <>
            <style>{tooltipStyles}</style>
            <SideMenu />
            <div style={{
                minHeight: "100vh",
                backgroundColor: "rgba(88, 168, 76, 0.85)",
                padding: "2rem",
                paddingLeft: "80px"
            }}>
                <div style={{
                    maxWidth: "1200px",
                    margin: "0 auto"
                }}>
                    <h1 style={{
                        fontSize: "2rem",
                        fontWeight: "bold",
                        marginBottom: "2rem",
                        color: "#000"
                    }}>
                        Personnels
                    </h1>                <div style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "1rem"
                }}>
                    {teams.map((team) => (
                        <div
                            key={team.id}
                            style={{
                                backgroundColor: "white",
                                borderRadius: "8px",
                                boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                                overflow: "hidden"
                            }}
                        >
                            {/* En-tête de l'équipe */}
                            <button
                                onClick={() => toggleTeam(team.id)}
                                style={{
                                    width: "100%",
                                    padding: "1.5rem",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    backgroundColor: expandedTeamId === team.id ? "#C997EA" : "white",
                                    color: expandedTeamId === team.id ? "white" : "#333",
                                    border: "none",
                                    cursor: "pointer",
                                    transition: "background-color 0.2s"
                                }}
                            >
                                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                                    <span style={{
                                        fontSize: "1.5rem",
                                        fontWeight: "bold"
                                    }}>
                                        Équipe {team.number}
                                    </span>
                                    <span style={{
                                        fontSize: "1rem",
                                        opacity: 0.8
                                    }}>
                                        {team.name}
                                    </span>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                                    <span style={{
                                        fontSize: "0.9rem",
                                        opacity: 0.8
                                    }}>
                                        {team.users.length} membre{team.users.length > 1 ? "s" : ""}
                                    </span>
                                    <span style={{
                                        fontSize: "1.5rem",
                                        transition: "transform 0.2s",
                                        transform: expandedTeamId === team.id ? "rotate(180deg)" : "rotate(0deg)"
                                    }}>
                                        ▼
                                    </span>
                                </div>
                            </button>

                            {/* Contenu déployé */}
                            {expandedTeamId === team.id && (
                                <div style={{ padding: "1.5rem", borderTop: "1px solid #e0e0e0" }}>
                                    {/* Frise chronologique */}
                                    {team.projects.length > 0 && (
                                        <div style={{ marginBottom: "1.5rem" }}>
                                            <Timeline projects={team.projects} />
                                        </div>
                                    )}                                    {/* Liste des membres */}
                                    <div>
                                        <h3 style={{
                                            fontSize: "1.1rem",
                                            fontWeight: "600",
                                            marginBottom: "0.75rem",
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
                                                <div
                                                    key={user.id}
                                                    style={{
                                                        position: "relative",
                                                        padding: "1rem",
                                                        backgroundColor: "#f9f9f9",
                                                        borderRadius: "4px",
                                                        border: "1px solid #e0e0e0"
                                                    }}
                                                    onMouseEnter={() => setHoveredUserId(user.id)}
                                                    onMouseLeave={() => setHoveredUserId(null)}
                                                >
                                                    <div style={{
                                                        fontWeight: "500",
                                                        marginBottom: "0.5rem",
                                                        color: "#000"
                                                    }}>
                                                        {user.lastName.toUpperCase()} {user.firstName}
                                                    </div>
                                                    {user.phone && (
                                                        <div style={{
                                                            fontSize: "0.85rem",
                                                            color: "#666",
                                                            marginBottom: "0.25rem"
                                                        }}>
                                                            📞 {user.phone}
                                                        </div>
                                                    )}
                                                    {user.address && (
                                                        <div style={{
                                                            fontSize: "0.85rem",
                                                            color: "#666"
                                                        }}>
                                                            📍 {user.address}
                                                        </div>
                                                    )}
                                                    
                                                    {/* Bouton de suppression au survol */}
                                                    {hoveredUserId === user.id && (
                                                        <button
                                                            onClick={() => handleRemoveMember(team.id, user.id)}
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
                                                        >
                                                            ✕
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                        
                                        {/* Bouton Ajouter des agents */}
                                        <div style={{ marginTop: "1.5rem", textAlign: "right" }}>
                                            <button
                                                onClick={() => {
                                                    setSearchParams({ expanded: String(team.id) });
                                                    navigate(`/staff/addMemberToTeam/${team.id}?expanded=${team.id}`);
                                                }}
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
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {teams.length === 0 && (
                    <div style={{
                        padding: "3rem",
                        textAlign: "center",
                        backgroundColor: "white",
                        borderRadius: "8px",
                        color: "#666"
                    }}>
                        Aucune équipe enregistrée
                    </div>
                )}
                </div>
            </div>
            
            {/* Outlet pour les routes modales */}
            <Outlet />
        </>
    );
}
