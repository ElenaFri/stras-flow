import { useState, useEffect } from "react";
import {
  redirect,
  useNavigate,
  Outlet,
  useSearchParams,
} from "react-router";
import type { Route } from "./+types/staff";
import { API_BASE_URL } from "~/components/map/constants";
import { SideMenu } from "~/components/map/SideMenu";
import { TeamCard } from "~/components/staff/TeamCard";
import { EventHeader } from "~/components/shared/EventHeader";
import { CreateTeamModal } from "~/components/staff/CreateTeamModal";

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
  email?: string;
  phone?: string;
  address?: string;
  teams?: Array<{ id: number; number: number; name: string }>;
}

export interface Team {
  id: number;
  number: number;
  name: string;
  users: User[];
  event?: {
    id: number;
    title: string;
    startDate: string;
  };
  eventId?: number;
}

export function meta() {
  return [
    { title: "Équipes - Stras' Flow" },
    { name: "description", content: "Gestion des équipes et du personnel" },
  ];
}

export async function loader() {
  const [teamsResponse, usersResponse] = await Promise.all([
    fetch(`${API_BASE_URL}/teams`),
    fetch(`${API_BASE_URL}/users`),
  ]);

  if (!teamsResponse.ok || !usersResponse.ok) {
    throw new Error("Erreur lors du chargement des données");
  }

  const teams: Team[] = await teamsResponse.json();
  const allUsers: User[] = await usersResponse.json();

  return { teams, allUsers };
}

export async function clientLoader({
  serverLoader,
}: {
  serverLoader: () => Promise<any>;
}) {
  if (
    typeof window !== "undefined" &&
    sessionStorage.getItem("authenticated") !== "true"
  ) {
    throw redirect("/");
  }

  const data = await serverLoader();

  // Filtrer les équipes selon l'événement sélectionné
  const selectedEventId = sessionStorage.getItem("selectedEventId");
  if (selectedEventId) {
    const filteredTeams = data.teams.filter(
      (team: Team) => team.eventId === parseInt(selectedEventId),
    );
    return { teams: filteredTeams, allUsers: data.allUsers };
  }

  return data;
}

export default function StaffPage({ loaderData }: Route.ComponentProps) {
  const { teams } = loaderData;
  const [searchParams, setSearchParams] = useSearchParams();
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(() => {
    const teamId = searchParams.get("expanded");
    return teamId ? Number(teamId) : null;
  });
  const [isMenuExpanded, setIsMenuExpanded] = useState(false);
  const [showCreateTeamModal, setShowCreateTeamModal] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const teamId = searchParams.get("expanded");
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
      const response = await fetch(
        `${API_BASE_URL}/teams/${teamId}/members/${userId}`,
        {
          method: "DELETE",
        },
      );

      if (response.ok) {
        window.location.href = `/staff?expanded=${teamId}`;
      }
    } catch (error) {
      console.error("Erreur lors de la suppression du membre:", error);
    }
  };

  const handleDeleteTeam = async (teamId: number) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cette équipe ? Tous les membres seront retirés de l'équipe.")) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/teams/${teamId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        window.location.href = "/staff";
      } else {
        alert("Erreur lors de la suppression de l'équipe");
      }
    } catch (error) {
      console.error("Erreur lors de la suppression de l'équipe:", error);
      alert("Erreur lors de la suppression de l'équipe");
    }
  };

  const _handleUpdateUser = async (userId: number, updates: Partial<User>) => {
    try {
      const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });

      if (response.ok) {
        window.location.reload();
      }
    } catch (error) {
      console.error("Erreur lors de la mise à jour:", error);
    }
  };

  const _handleDeleteUser = async (userId: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        window.location.reload();
      }
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
    }
  };

  const selectedEventId = typeof window !== "undefined" 
    ? (sessionStorage.getItem("selectedEventId") ? parseInt(sessionStorage.getItem("selectedEventId")!) : null)
    : null;

  return (
    <>
      <style>{tooltipStyles}</style>
      <EventHeader
        color="violet"
        isMenuExpanded={isMenuExpanded}
        offsetFromMenu={20}
        eventId={selectedEventId}
      />
      <SideMenu onExpandedChange={setIsMenuExpanded} />
      <div
        style={{
          minHeight: "100vh",
          backgroundColor: "rgba(88, 168, 76, 0.85)",
          padding: "2rem",
          paddingLeft: isMenuExpanded ? "260px" : "20px",
          paddingTop: "100px",
          transition: "padding-left 0.3s ease",
        }}
      >
        <div
          style={{
            maxWidth: "1600px",
            margin: "0 auto",
          }}
        >
          <h1
            style={{
              fontSize: "2rem",
              fontWeight: "bold",
              marginBottom: "2rem",
              color: "#000",
            }}
          >
            Équipes
          </h1>

          {/* Bouton de création d'équipe */}
          <button
            onClick={() => setShowCreateTeamModal(true)}
            style={{
              padding: "1rem 2rem",
              backgroundColor: "#D8B51E",
              color: "white",
              border: "3px solid #C4A71A",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "1.1rem",
              fontWeight: "700",
              marginBottom: "1.5rem",
              boxShadow: "0 4px 8px rgba(0,0,0,0.2)",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#C4A71A";
              e.currentTarget.style.transform = "scale(1.05)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "#D8B51E";
              e.currentTarget.style.transform = "scale(1)";
            }}
          >
            ➕ Créer une équipe
          </button>

          {/* Liste des équipes */}
          <div
            style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
          >
            {teams.map((team: any) => (
              <TeamCard
                key={team.id}
                team={team}
                isExpanded={expandedTeamId === team.id}
                onToggle={toggleTeam}
                onAddMembers={(teamId) => {
                  setSearchParams({ expanded: String(teamId) });
                  navigate(
                    `/staff/addMemberToTeam/${teamId}?expanded=${teamId}`,
                  );
                }}
                onRemoveMember={handleRemoveMember}
                onDeleteTeam={handleDeleteTeam}
              />
            ))}
            {teams.length === 0 && (
              <div
                style={{
                  padding: "3rem",
                  textAlign: "center",
                  backgroundColor: "white",
                  borderRadius: "8px",
                  color: "#666",
                }}
              >
                Aucune équipe affectée à cet événement
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de création d'équipe */}
      {showCreateTeamModal && (
        <CreateTeamModal
          onClose={() => setShowCreateTeamModal(false)}
          onSuccess={() => {
            setShowCreateTeamModal(false);
            window.location.reload();
          }}
          eventId={parseInt(sessionStorage.getItem("selectedEventId") || "0")}
        />
      )}

      {/* Outlet pour les routes modales */}
      <Outlet />
    </>
  );
}
