import { useState, useEffect } from "react";
import { useLoaderData, redirect, useNavigate, Outlet, useSearchParams } from "react-router";
import type { Route } from "./+types/staff";
import { API_BASE_URL } from "~/components/map/constants";
import { SideMenu } from "~/components/map/SideMenu";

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
                                            <div style={{ 
                                                position: "relative",
                                                height: "80px",
                                                marginBottom: "1rem",
                                                paddingRight: "20px"
                                            }}>
                                                {/* Conteneur de la frise avec forme de flèche */}
                                                <div style={{
                                                    position: "absolute",
                                                    top: 0,
                                                    left: 0,
                                                    right: 0,
                                                    height: "100%",
                                                    clipPath: "polygon(0 0, calc(100% - 20px) 0, 100% 50%, calc(100% - 20px) 100%, 0 100%)",
                                                    overflow: "hidden"
                                                }}>
                                                    {/* Bandes de mois en arrière-plan */}
                                                    {(() => {
                                                        const now = new Date();
                                                        const currentDay = now.getDate();
                                                        const daysInCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
                                                        const dayProgress = currentDay / daysInCurrentMonth;
                                                        
                                                        const months = [];
                                                        // Calculer le décalage pour avoir "aujourd'hui" au centre (50%)
                                                        const offsetMonths = -0.5 + dayProgress;
                                                        
                                                        for (let i = 0; i < 6; i++) {
                                                            const monthIndex = Math.floor(offsetMonths + i);
                                                            const monthDate = new Date(now.getFullYear(), now.getMonth() + monthIndex, 1);
                                                            const monthName = monthDate.toLocaleDateString("fr-FR", { month: "long" });
                                                            const bgColor = (monthIndex % 2 === 0) ? "#C997EA" : "#D9D9D9";
                                                            
                                                            const leftPos = ((i - offsetMonths + monthIndex) / 6) * 100;
                                                            
                                                            months.push(
                                                                <div key={i} style={{
                                                                    position: "absolute",
                                                                    left: `${leftPos}%`,
                                                                    width: `${100 / 6}%`,
                                                                    height: "100%",
                                                                    backgroundColor: bgColor,
                                                                    display: "flex",
                                                                    alignItems: "center",
                                                                    justifyContent: "center",
                                                                    fontSize: "0.85rem",
                                                                    fontWeight: "600",
                                                                    color: "#000",
                                                                    textTransform: "capitalize",
                                                                    borderRight: i < 5 ? "1px solid rgba(0,0,0,0.1)" : "none"
                                                                }}>
                                                                    {monthName}
                                                                </div>
                                                            );
                                                        }
                                                        return months;
                                                    })()}
                                                    
                                                    {/* Marqueur date actuelle (jaune) - toujours au centre */}
                                                    <div style={{
                                                        position: "absolute",
                                                        top: "50%",
                                                        left: "50%",
                                                        transform: "translate(-50%, -50%)",
                                                        width: "4px",
                                                        height: "60px",
                                                        backgroundColor: "#FFD700",
                                                        zIndex: 15
                                                    }} />
                                                    
                                                    {/* Projets sur la frise */}
                                                    {(() => {
                                                        const now = new Date();
                                                        const currentDay = now.getDate();
                                                        const daysInCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
                                                        const dayProgress = currentDay / daysInCurrentMonth;
                                                        const offsetMonths = -0.5 + dayProgress;
                                                        
                                                        const startDate = new Date(now.getFullYear(), now.getMonth() + Math.floor(offsetMonths), 1);
                                                        const endDate = new Date(now.getFullYear(), now.getMonth() + Math.floor(offsetMonths) + 6, 0);
                                                        const totalRange = endDate.getTime() - startDate.getTime();
                                                        
                                                        return team.projects.map((project) => {
                                                            const projectDate = new Date(project.date);
                                                            const offset = projectDate.getTime() - startDate.getTime();
                                                            const position = (offset / totalRange) * 100;
                                                        
                                                        // Afficher seulement si dans la plage visible
                                                        if (position < 0 || position > 100) return null;
                                                        
                                                        return (
                                                            <div
                                                                key={project.id}
                                                                style={{
                                                                    position: "absolute",
                                                                    left: `${position}%`,
                                                                    top: "50%",
                                                                    transform: "translate(-50%, -50%)",
                                                                    zIndex: 20
                                                                }}
                                                            >
                                                                <div 
                                                                    className="project-marker"
                                                                    style={{
                                                                        width: "18px",
                                                                        height: "18px",
                                                                        borderRadius: "50%",
                                                                        backgroundColor: "#FFD700",
                                                                        border: "2px solid white",
                                                                        cursor: "pointer",
                                                                        boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                                                                        position: "relative"
                                                                    }}
                                                                >
                                                                    {/* Bulle au survol */}
                                                                    <div className="project-tooltip" style={{
                                                                        position: "absolute",
                                                                        bottom: "calc(100% + 10px)",
                                                                        left: "50%",
                                                                        transform: "translateX(-50%)",
                                                                        backgroundColor: "rgba(0, 0, 0, 0.9)",
                                                                        color: "white",
                                                                        padding: "8px 12px",
                                                                        borderRadius: "4px",
                                                                        fontSize: "0.8rem",
                                                                        whiteSpace: "nowrap",
                                                                        opacity: 0,
                                                                        pointerEvents: "none",
                                                                        transition: "opacity 0.2s",
                                                                        zIndex: 30
                                                                    }}>
                                                                        <div style={{ fontWeight: "600", marginBottom: "2px" }}>
                                                                            {project.name}
                                                                        </div>
                                                                        <div>
                                                                            {projectDate.toLocaleDateString("fr-FR")}
                                                                        </div>
                                                                        {/* Flèche de la bulle */}
                                                                        <div style={{
                                                                            position: "absolute",
                                                                            top: "100%",
                                                                            left: "50%",
                                                                            transform: "translateX(-50%)",
                                                                            width: 0,
                                                                            height: 0,
                                                                            borderLeft: "5px solid transparent",
                                                                            borderRight: "5px solid transparent",
                                                                            borderTop: "5px solid rgba(0, 0, 0, 0.9)"
                                                                        }} />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                                    });
                                                                })()}
                                                </div>
                                            </div>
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
