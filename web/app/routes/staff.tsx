import { useState, useEffect } from "react";
import { useLoaderData, redirect, useNavigate, Outlet, useSearchParams } from "react-router";
import type { Route } from "./+types/staff";
import { API_BASE_URL } from "~/components/map/constants";
import { SideMenu } from "~/components/map/SideMenu";
import { TeamCard } from "~/components/staff/TeamCard";

// CSS pour l'effet de survol des bulles
const tooltipStyles = `
    .project-marker:hover .project-tooltip {
        opacity: 1 !important;
    }
`;

export interface User {
    id: number;
    firstName: string;
    lastName: string;
    phone?: string;
    address?: string;
}

export interface Team {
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
                    </h1>

                    <div>
                        {teams.map((team) => (
                            <TeamCard
                                key={team.id}
                                team={team}
                                isExpanded={expandedTeamId === team.id}
                                onToggle={toggleTeam}
                                onAddMembers={(teamId) => {
                                    setSearchParams({ expanded: String(teamId) });
                                    navigate(`/staff/addMemberToTeam/${teamId}?expanded=${teamId}`);
                                }}
                                onRemoveMember={handleRemoveMember}
                            />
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
