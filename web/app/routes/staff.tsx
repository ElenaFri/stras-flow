import { useState, useEffect } from "react";
import { useLoaderData, redirect, useNavigate, Outlet, useSearchParams } from "react-router";
import type { Route } from "./+types/staff";
import { API_BASE_URL } from "~/components/map/constants";
import { SideMenu } from "~/components/map/SideMenu";
import { TeamCard } from "~/components/staff/TeamCard";
import { UserListItem } from "~/components/staff/UserListItem";
import { AddUserModal } from "~/components/staff/AddUserModal";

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
    teams?: Array<{ id: number; number: number; name: string }>;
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
    const [teamsResponse, usersResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/teams`),
        fetch(`${API_BASE_URL}/users`)
    ]);
    
    if (!teamsResponse.ok || !usersResponse.ok) {
        throw new Error("Erreur lors du chargement des données");
    }
    
    const teams: Team[] = await teamsResponse.json();
    const allUsers: User[] = await usersResponse.json();
    
    // Trier les utilisateurs par ordre alphabétique (nom puis prénom)
    allUsers.sort((a, b) => {
        const lastNameCompare = a.lastName.localeCompare(b.lastName);
        if (lastNameCompare !== 0) return lastNameCompare;
        return a.firstName.localeCompare(b.firstName);
    });
    
    return { teams, allUsers };
}

export async function clientLoader({ serverLoader }: { serverLoader: () => Promise<any> }) {
    if (typeof window !== 'undefined' && sessionStorage.getItem('authenticated') !== 'true') {
        throw redirect("/");
    }
    return serverLoader();
}

export default function StaffPage({ loaderData }: Route.ComponentProps) {
    const { teams, allUsers } = loaderData;
    const [searchParams, setSearchParams] = useSearchParams();
    const [expandedTeamId, setExpandedTeamId] = useState<number | null>(() => {
        const teamId = searchParams.get('expanded');
        return teamId ? Number(teamId) : null;
    });
    const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
    const [editingUserId, setEditingUserId] = useState<number | null>(null);
    const [showAddUserModal, setShowAddUserModal] = useState(false);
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

    const handleUpdateUser = async (userId: number, updates: Partial<User>) => {
        try {
            const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updates)
            });
            
            if (response.ok) {
                window.location.reload();
            }
        } catch (error) {
            console.error('Erreur lors de la mise à jour:', error);
        }
    };

    const handleDeleteUser = async (userId: number) => {
        try {
            const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                window.location.reload();
            }
        } catch (error) {
            console.error('Erreur lors de la suppression:', error);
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
                    maxWidth: "1600px",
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

                    {/* Disposition deux colonnes */}
                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 400px",
                        gap: "2rem",
                        alignItems: "start"
                    }}>
                        {/* Colonne gauche : Équipes */}
                        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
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

                        {/* Colonne droite : Liste de tous les utilisateurs */}
                        <div style={{
                            backgroundColor: "white",
                            borderRadius: "8px",
                            overflow: "hidden",
                            maxHeight: "calc(100vh - 200px)",
                            display: "flex",
                            flexDirection: "column",
                            position: "sticky",
                            top: "2rem"
                        }}>
                            {/* Header violet */}
                            <div style={{
                                backgroundColor: "#C997EA",
                                padding: "1rem",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center"
                            }}>
                                <h2 style={{ margin: 0, color: "#000", fontSize: "1.25rem", fontWeight: "600" }}>
                                    Agents
                                </h2>
                                <button
                                    onClick={() => setShowAddUserModal(true)}
                                    style={{
                                        width: "32px",
                                        height: "32px",
                                        borderRadius: "50%",
                                        border: "none",
                                        backgroundColor: "#D8B51E",
                                        cursor: "pointer",
                                        fontSize: "1.5rem",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        transition: "background-color 0.2s",
                                        color: "#000",
                                        fontWeight: "bold"
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#c4a31a"}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "#D8B51E"}
                                    title="Ajouter un agent"
                                >
                                    +
                                </button>
                            </div>
                            
                            {/* Liste scrollable */}
                            <div style={{
                                overflowY: "auto",
                                flex: 1
                            }}>
                                {allUsers.map((user) => (
                                    <UserListItem
                                        key={user.id}
                                        user={user}
                                        isSelected={selectedUserId === user.id}
                                        isEditing={editingUserId === user.id}
                                        onSelect={() => setSelectedUserId(selectedUserId === user.id ? null : user.id)}
                                        onStartEdit={() => {
                                            setEditingUserId(user.id);
                                            setSelectedUserId(user.id);
                                        }}
                                        onCancelEdit={() => setEditingUserId(null)}
                                        onSave={(updates) => handleUpdateUser(user.id, updates)}
                                        onDelete={() => handleDeleteUser(user.id)}
                                    />
                                ))}
                                {allUsers.length === 0 && (
                                    <div style={{
                                        padding: "2rem",
                                        textAlign: "center",
                                        color: "#666"
                                    }}>
                                        Aucun utilisateur
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Outlet pour les routes modales */}
            <Outlet />
            
            {/* Modal d'ajout d'utilisateur */}
            {showAddUserModal && (
                <AddUserModal
                    onClose={() => setShowAddUserModal(false)}
                    onSuccess={() => {
                        setShowAddUserModal(false);
                        window.location.reload();
                    }}
                />
            )}
        </>
    );
}
