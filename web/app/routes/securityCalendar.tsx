import { useState } from "react";
import { redirect, useRevalidator } from "react-router";
import { toast } from "~/utils/toast";
import { assignEquipmentToTeam } from "~/utils/teamAssignment";
import { generatePlanningPDF } from "~/components/export/GeneratePDFPlanign";
import { HiddenMapForPDF } from "~/components/export/HiddenMapForPDF";
import { SideMenu } from "~/components/map/SideMenu";
import { API_BASE_URL } from "~/components/map/constants";
import { TeamSelector } from "~/components/intervention/TeamSelector";
import { EventHeader } from "~/components/shared/EventHeader";
import { MapPreview } from "~/components/calendar/MapPreview";
import type { Event } from "~/types/calendar";

// Composant pour afficher une carte d'équipement
function EquipmentCard({
  equipment,
  actionType,
  teams,
  plannings,
  onTeamAssign,
  onHover,
  onDateTimeChange,
}: {
  equipment: any;
  actionType: "INSTALL" | "REMOVE";
  teams: any[];
  plannings: any[];
  onTeamAssign: (equipmentId: number, teamId: number, actionType: "INSTALL" | "REMOVE", dateTime: string) => Promise<void>;
  onHover: (equipment: any | null) => void;
  onDateTimeChange: (equipmentId: number, actionType: "INSTALL" | "REMOVE", newDateTime: string) => Promise<void>;
}) {
  const [localError, setLocalError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditingDate, setIsEditingDate] = useState(false);

  const getAssignedTeam = (): any | null => {
    for (const planning of plannings) {
      const action = planning.actions?.find(
        (a: any) => a.equipmentId === equipment.id && a.type === actionType
      );
      if (action) {
        return teams.find((t) => t.id === planning.teamId) || null;
      }
    }
    return null;
  };

  const checkTeamConflict = (teamId: number, dateTime: string): string | null => {
    const targetDate = new Date(dateTime);
    
    for (const planning of plannings) {
      if (planning.teamId !== teamId) continue;

      for (const action of planning.actions || []) {
        if (action.equipmentId === equipment.id) continue;
        if (action.type !== actionType) continue;

        const actionDate = new Date(action.at);
        const timeDiff = Math.abs(targetDate.getTime() - actionDate.getTime());
        const hoursDiff = timeDiff / (1000 * 60 * 60);

        if (hoursDiff < 1) {
          return `Cette équipe est déjà assignée au même moment`;
        }
      }
    }
    return null;
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleTeamChange = async (teamId: number) => {
    const dateTime = actionType === "INSTALL" ? equipment.installAt! : equipment.removeAt!;
    
    const conflictError = checkTeamConflict(teamId, dateTime);

    if (conflictError) {
      setLocalError(conflictError);
      setTimeout(() => setLocalError(null), 3000);
      return;
    }

    setLocalError(null);
    await onTeamAssign(equipment.id, teamId, actionType, dateTime);
  };

  const assignedTeam = getAssignedTeam();
  const dateTime = actionType === "INSTALL" ? equipment.installAt : equipment.removeAt;

  const formatDateTimeForInput = (dateStr: string | null) => {
    if (!dateStr) {
      // Date par défaut : maintenant
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");
      const hours = String(now.getHours()).padStart(2, "0");
      const minutes = String(now.getMinutes()).padStart(2, "0");
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    }
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const handleDateTimeChange = async (newDateTime: string) => {
    if (!newDateTime) return;
    await onDateTimeChange(equipment.id, actionType, newDateTime);
    setIsEditingDate(false);
  };

  return (
    <div
      onClick={() => setIsExpanded(!isExpanded)}
      onDoubleClick={() => setIsExpanded(false)}
      onMouseEnter={() => onHover(equipment)}
      onMouseLeave={() => onHover(null)}
      style={{
        border: "1px solid #e0e0e0",
        borderRadius: "4px",
        padding: isExpanded ? "0.75rem" : "0.5rem",
        backgroundColor: "white",
        cursor: "pointer",
        transition: "all 0.2s",
      }}
    >
      {/* En-tête toujours visible */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
        <div style={{ fontWeight: 600, color: "#000", fontSize: "0.9rem", flex: 1 }}>
          {equipment.type.name} × {equipment.elements}
          {equipment.elementLength ? ` (${equipment.elementLength}m)` : ""}
        </div>
        {isEditingDate ? (
          <input
            type="datetime-local"
            defaultValue={formatDateTimeForInput(dateTime)}
            onChange={(e) => handleDateTimeChange(e.target.value)}
            onBlur={() => setIsEditingDate(false)}
            onClick={(e) => e.stopPropagation()}
            autoFocus
            style={{
              fontSize: "0.8rem",
              padding: "0.25rem 0.5rem",
              border: "2px solid #8A33A6",
              borderRadius: "4px",
              color: "#8A33A6",
              fontWeight: 500,
            }}
          />
        ) : (
          <div 
            onClick={(e) => {
              e.stopPropagation();
              setIsEditingDate(true);
            }}
            style={{ 
              fontSize: "0.8rem", 
              color: dateTime ? "#8A33A6" : "#999", 
              fontWeight: 500, 
              whiteSpace: "nowrap",
              cursor: "pointer",
              padding: "0.25rem 0.5rem",
              borderRadius: "4px",
              backgroundColor: dateTime ? "rgba(138, 51, 166, 0.1)" : "rgba(153, 153, 153, 0.1)",
            }}
            title="Cliquer pour modifier"
          >
            {dateTime ? formatDateTime(dateTime) : "Pas de date"}
          </div>
        )}
        <div style={{ 
          fontSize: "0.8rem", 
          color: "#666", 
          transition: "transform 0.2s",
          transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
          marginLeft: "0.25rem"
        }}>
          ▼
        </div>
      </div>

      {/* Détails dépliables */}
      {isExpanded && (
        <div style={{ marginTop: "0.75rem" }} onClick={(e) => e.stopPropagation()}>
          <div style={{ fontSize: "0.85rem", color: "#666", marginBottom: "0.5rem" }}>
            Lat: {equipment.lat.toFixed(6)}, Lon: {equipment.lon.toFixed(6)}
          </div>

          {equipment.comment && (
            <div style={{ fontSize: "0.85rem", color: "#666", marginBottom: "0.75rem", fontStyle: "italic" }}>
              {equipment.comment}
            </div>
          )}

          {localError && (
            <div style={{
              padding: "0.5rem",
              backgroundColor: "#fee",
              color: "#c00",
              borderRadius: "4px",
              fontSize: "0.85rem",
              marginBottom: "0.75rem"
            }}>
              {localError}
            </div>
          )}

          <div>
            <select
              value={assignedTeam?.id || ""}
              onChange={(e) => {
                e.stopPropagation();
                const teamId = e.target.value ? parseInt(e.target.value) : null;
                if (teamId && teamId !== assignedTeam?.id) {
                  handleTeamChange(teamId);
                }
              }}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                padding: "0.5rem",
                border: localError ? "2px solid #c00" : "1px solid #ddd",
                borderRadius: "4px",
                fontSize: "0.85rem",
                color: assignedTeam ? "#000" : "#666",
                backgroundColor: assignedTeam ? "#e8f5e9" : "white",
                cursor: "pointer",
                fontWeight: assignedTeam ? 500 : 400,
              }}
            >
              <option value="">Assigner à une équipe...</option>
              {teams
                .filter((team) => team.eventId === equipment.eventId)
                .map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}

export function meta() {
  return [
    { title: "Plannings - Stras' Flow" },
    { name: "description", content: "Plannings des interventions de sécurité" },
  ];
}

export async function loader() {
  const [eventsResponse, equipmentsResponse, teamsResponse] =
    await Promise.all([
      fetch(`${API_BASE_URL}/events`),
      fetch(`${API_BASE_URL}/equipments`),
      fetch(`${API_BASE_URL}/teams`),
    ]);

  if (!eventsResponse.ok || !equipmentsResponse.ok || !teamsResponse.ok) {
    throw new Error("Erreur lors du chargement des données");
  }

  const events: Event[] = await eventsResponse.json();
  const equipments = await equipmentsResponse.json();
  const teams = await teamsResponse.json();

  // Récupérer le planning de chaque équipe (1 planning max par équipe)
  const planningsPromises = teams.map((team: any) =>
    fetch(`${API_BASE_URL}/assignments/team/${team.id}`)
      .then(res => res.ok ? res.json() : [])
      .catch(() => [])
  );
  const planningsArrays = await Promise.all(planningsPromises);
  // Chaque équipe retourne un tableau de plannings, on aplatit pour avoir un seul tableau
  const plannings = planningsArrays.flat();

  return { events, equipments, teams, plannings };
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
  return serverLoader();
}

export default function SecurityCalendarPage({
  loaderData,
}: {
  loaderData: { events: Event[]; equipments: any[]; teams: any[]; plannings: any[] };
}) {
  const { events, equipments, teams, plannings } = loaderData;
  const revalidator = useRevalidator();
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<any | null>(null);
  const [hoveredEquipment, setHoveredEquipment] = useState<any | null>(null);
  const [isMenuExpanded, setIsMenuExpanded] = useState(false);
  const [hiddenMap, setHiddenMap] = useState<any>(null);

  // Récupérer l'événement sélectionné depuis sessionStorage
  const [selectedEventId, setSelectedEventId] = useState<number | null>(() => {
    if (typeof window !== "undefined") {
      const stored = sessionStorage.getItem("selectedEventId");
      return stored ? parseInt(stored, 10) : null;
    }
    return null;
  });

  // Filtrer les équipements selon l'événement sélectionné
  const filteredEquipments = selectedEventId
    ? equipments.filter((eq: any) => eq.eventId === selectedEventId)
    : equipments;

  // Filtrer séparément pour les installations et les retraits
  // Afficher TOUS les équipements, même sans dates (pour pouvoir les planifier)
  const displayedInstallEquipments = (selectedTeam
    ? filteredEquipments.filter((eq: any) => {
        // Vérifier si l'équipement a une action INSTALL assignée à cette équipe
        for (const planning of plannings) {
          if (planning.teamId !== selectedTeam.id) continue;
          const hasInstallAction = planning.actions?.some((a: any) => a.equipmentId === eq.id && a.type === "INSTALL");
          if (hasInstallAction) return true;
        }
        return false;
      })
    : filteredEquipments) // Tous les équipements, avec ou sans installAt
    .sort((a: any, b: any) => {
      // Les équipements SANS date en premier
      if (!a.installAt && b.installAt) return -1;
      if (a.installAt && !b.installAt) return 1;
      if (a.installAt && b.installAt) return new Date(a.installAt).getTime() - new Date(b.installAt).getTime();
      return 0;
    });

  const displayedRemoveEquipments = (selectedTeam
    ? filteredEquipments.filter((eq: any) => {
        // Vérifier si l'équipement a une action REMOVE assignée à cette équipe
        for (const planning of plannings) {
          if (planning.teamId !== selectedTeam.id) continue;
          const hasRemoveAction = planning.actions?.some((a: any) => a.equipmentId === eq.id && a.type === "REMOVE");
          if (hasRemoveAction) return true;
        }
        return false;
      })
    : filteredEquipments) // Tous les équipements, avec ou sans removeAt
    .sort((a: any, b: any) => {
      // Les équipements SANS date en premier
      if (!a.removeAt && b.removeAt) return -1;
      if (a.removeAt && !b.removeAt) return 1;
      if (a.removeAt && b.removeAt) return new Date(a.removeAt).getTime() - new Date(b.removeAt).getTime();
      return 0;
    });

  const handleTeamAssign = async (
    equipmentId: number,
    teamId: number,
    actionType: "INSTALL" | "REMOVE",
    dateTime: string
  ) => {
    const result = await assignEquipmentToTeam(
      equipmentId,
      teamId,
      actionType,
      dateTime,
      plannings
    );

    if (result.success) {
      toast.success(`Équipement assigné à l'équipe pour ${actionType === "INSTALL" ? "la pose" : "la dépose"}`);
      revalidator.revalidate();
    } else {
      toast.error(`Erreur: ${result.error}`);
    }
  };

  const handleDateTimeChange = async (
    equipmentId: number,
    actionType: "INSTALL" | "REMOVE",
    newDateTime: string
  ) => {
    try {
      const field = actionType === "INSTALL" ? "installAt" : "removeAt";
      const response = await fetch(`${API_BASE_URL}/equipments/${equipmentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: newDateTime }),
      });

      if (!response.ok) {
        throw new Error("Erreur lors de la mise à jour de la date");
      }

      toast.success(`Date de ${actionType === "INSTALL" ? "pose" : "dépose"} mise à jour`);
      revalidator.revalidate();
    } catch (error) {
      toast.error("Erreur lors de la mise à jour de la date");
      console.error(error);
    }
  };

  return (
    <>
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
              marginBottom: "1rem",
              color: "#000",
            }}
          >
            Plannings
          </h1>

          {/* Sélecteur d'équipe et bouton PDF */}
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
            <TeamSelector
              teams={teams.filter(team => 
                plannings.some(p => p.teamId === team.id && p.actions && p.actions.length > 0)
              )}
              selectedTeam={selectedTeam}
              onSelectTeam={setSelectedTeam}
            />
            {selectedTeam && (
              <button
                type="button"
                onClick={async () => {
                  const currentEvent = selectedEvent || events.find((ev) => ev.id === selectedEventId);
                  if (!currentEvent) {
                    toast.warning("Sélectionnez un événement avant d'exporter.");
                    return;
                  }

                  // Export pour l'équipe sélectionnée
                  const teamPlannings = plannings.filter(p => p.teamId === selectedTeam.id);

                  if (teamPlannings.length === 0) {
                    toast.warning(`Aucune intervention planifiée pour ${selectedTeam.name}`);
                    return;
                  }

                  const allActions = teamPlannings.flatMap(p => p.actions || []);

                  if (allActions.length === 0) {
                    toast.warning(`Aucune action planifiée pour ${selectedTeam.name}`);
                    return;
                  }

                  // Vérifier que les actions ont les données nécessaires
                  const validActions = allActions.filter(a => 
                    a && a.equipment && a.equipment.lat && a.equipment.lon && a.equipment.type
                  );

                  if (validActions.length === 0) {
                    toast.error("Les données des équipements sont incomplètes");
                    return;
                  }

                  try {
                    await generatePlanningPDF({
                      event: currentEvent,
                      teamPlanning: {
                        teamId: selectedTeam.id,
                        teamName: selectedTeam.name,
                        actions: validActions,
                      },
                      mapInstance: hiddenMap,
                    });
                    toast.success("PDF généré avec succès");
                  } catch (error) {
                    console.error("Erreur lors de la génération du PDF", error);
                    const errorMessage = error instanceof Error ? error.message : "Erreur inconnue";
                    toast.error(`Impossible de générer le PDF: ${errorMessage}`);
                  }
                }}
                style={{
                  backgroundColor: "#4CAF50",
                  color: "white",
                  border: "none",
                  padding: "0.75rem 1.5rem",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: 600,
                  fontSize: "1rem",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
                }}
              >
                Imprimer
              </button>
            )}
          </div>

          {/* Grille adaptative : Poses | Déposes | Carte de prévisualisation */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: 
                selectedTeam && displayedInstallEquipments.length === 0 && displayedRemoveEquipments.length === 0
                  ? "450px"
                  : selectedTeam && displayedInstallEquipments.length === 0
                  ? "1fr 450px"
                  : selectedTeam && displayedRemoveEquipments.length === 0
                  ? "1fr 450px"
                  : "1fr 1fr 450px",
              gap: "2rem",
              minHeight: "calc(100vh - 300px)",
            }}
          >
            {/* Colonne 1 : Équipements à mettre en place */}
            {(!selectedTeam || displayedInstallEquipments.length > 0) && (
              <div>
                <div style={{ backgroundColor: "white", borderRadius: "8px", overflow: "hidden" }}>
                  <div style={{
                    backgroundColor: "#C997EA",
                    padding: "1rem",
                    borderBottom: "1px solid #ddd",
                  }}>
                    <h2 style={{ margin: 0, color: "#000", fontSize: "1.25rem", fontWeight: "600" }}>
                      Équipements à mettre en place ({displayedInstallEquipments.length})
                    </h2>
                  </div>
                  <div style={{ padding: "1rem" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                      {displayedInstallEquipments.length === 0 ? (
                        <div style={{ padding: "2rem", textAlign: "center", color: "#666" }}>
                          Aucun équipement à installer
                        </div>
                      ) : (
                        displayedInstallEquipments.map((equipment: any) => (
                          <EquipmentCard
                            key={equipment.id}
                            equipment={equipment}
                            actionType="INSTALL"
                            teams={teams}
                            plannings={plannings}
                            onTeamAssign={handleTeamAssign}
                            onHover={setHoveredEquipment}
                            onDateTimeChange={handleDateTimeChange}
                          />
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Colonne 2 : Équipements à retirer */}
            {(!selectedTeam || displayedRemoveEquipments.length > 0) && (
              <div>
                <div style={{ backgroundColor: "white", borderRadius: "8px", overflow: "hidden" }}>
                  <div style={{
                    backgroundColor: "#C997EA",
                    padding: "1rem",
                    borderBottom: "1px solid #ddd",
                  }}>
                    <h2 style={{ margin: 0, color: "#000", fontSize: "1.25rem", fontWeight: "600" }}>
                      Équipements à retirer ({displayedRemoveEquipments.length})
                    </h2>
                  </div>
                <div style={{ padding: "1rem" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                    {displayedRemoveEquipments.length === 0 ? (
                      <div style={{ padding: "2rem", textAlign: "center", color: "#666" }}>
                        Aucun équipement à retirer
                      </div>
                    ) : (
                      displayedRemoveEquipments.map((equipment: any) => (
                        <EquipmentCard
                          key={equipment.id}
                          equipment={equipment}
                          actionType="REMOVE"
                          teams={teams}
                          plannings={plannings}
                          onTeamAssign={handleTeamAssign}
                          onHover={setHoveredEquipment}
                          onDateTimeChange={handleDateTimeChange}
                        />
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
            )}

            {/* Colonne 3 : Carte de prévisualisation */}
            <div
              style={{
                position: "sticky",
                top: "120px",
                width: "400px",
                height: "400px",
              }}
            >
              <MapPreview equipment={hoveredEquipment} />
            </div>
          </div>
        </div>
      </div>

      {/* Carte cachée pour la génération de PDF */}
      <HiddenMapForPDF onMapReady={setHiddenMap} />
    </>
  );
}
