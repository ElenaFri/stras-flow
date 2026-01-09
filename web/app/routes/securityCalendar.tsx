import { useState } from "react";
import { redirect, useNavigate, useRevalidator } from "react-router";
import { generatePlanningPDF } from "~/components/export/GeneratePDFPlanign";
import { SideMenu } from "~/components/map/SideMenu";
import { API_BASE_URL } from "~/components/map/constants";
import { InterventionModal } from "~/components/intervention/InterventionModal";
import { ItemSelector } from "~/components/intervention/ItemSelector";
import { TeamSelector } from "~/components/intervention/TeamSelector";
import { EventHeader } from "~/components/shared/EventHeader";
import { InstallList } from "~/components/calendar/InstallList";
import { RemoveList } from "~/components/calendar/RemoveList";
import type { Event, PointOfInterest, HighlightedItem } from "~/types/calendar";
import {
  filterInstallPoints,
  filterRemovePoints,
  getEventStatus,
  getDaysUntil,
  getEventPoints,
} from "~/utils/calendarFilters";

export function meta() {
  return [
    { title: "Plannings - Stras' Flow" },
    { name: "description", content: "Plannings des interventions de sécurité" },
  ];
}

export async function loader() {
  const [eventsResponse, pointsResponse, equipmentsResponse, teamsResponse] =
    await Promise.all([
      fetch(`${API_BASE_URL}/events`),
      fetch(`${API_BASE_URL}/points`),
      fetch(`${API_BASE_URL}/equipments`),
      fetch(`${API_BASE_URL}/teams`),
    ]);

  if (!eventsResponse.ok || !pointsResponse.ok || !equipmentsResponse.ok || !teamsResponse.ok) {
    throw new Error("Erreur lors du chargement des données");
  }

  const events: Event[] = await eventsResponse.json();
  const allPoints: PointOfInterest[] = await pointsResponse.json();
  const equipments = await equipmentsResponse.json();
  const teams = await teamsResponse.json();

  // Récupérer les plannings de toutes les équipes
  const planningsPromises = teams.map((team: any) =>
    fetch(`${API_BASE_URL}/assignments/team/${team.id}`)
      .then(res => res.ok ? res.json() : [])
      .catch(() => [])
  );
  const planningsArrays = await Promise.all(planningsPromises);
  const plannings = planningsArrays.flat();

  // Associer les équipements aux points
  allPoints.forEach((point) => {
    point.equipments = equipments.filter((eq: any) => eq.poiId === point.id);
  });

  return { events, allPoints, teams, plannings };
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
  loaderData: { events: Event[]; allPoints: PointOfInterest[]; teams: any[]; plannings: any[] };
}) {
  const { events, allPoints, teams, plannings } = loaderData;
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<any | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<PointOfInterest | null>(
    null,
  );
  const [showModal, setShowModal] = useState(false);
  const [expandedEquipments, setExpandedEquipments] = useState<Set<number>>(
    new Set(),
  );
  const [isMenuExpanded, setIsMenuExpanded] = useState(false);
  const [highlightedItem, setHighlightedItem] = useState<HighlightedItem | null>(null);

  // Fonction pour trouver l'équipe assignée à un équipement pour un type d'action
  const getAssignedTeam = (equipmentId: number, actionType: "INSTALL" | "REMOVE") => {
    for (const planning of plannings) {
      const action = planning.actions?.find(
        (a: any) => a.equipmentId === equipmentId && a.type === actionType
      );
      if (action) {
        return planning.teamId;
      }
    }
    return null;
  };

  // Récupérer l'événement sélectionné depuis sessionStorage
  const [selectedEventId, _setSelectedEventId] = useState<number | null>(() => {
    if (typeof window !== "undefined") {
      const stored = sessionStorage.getItem("selectedEventId");
      return stored ? parseInt(stored, 10) : null;
    }
    return null;
  });

  // Filtrer les points pour l'événement sélectionné
  const filteredPoints = selectedEventId
    ? allPoints.filter((point: PointOfInterest) => point.eventId === selectedEventId)
    : [];

  // Filtrer et trier les points pour la pose et la dépose
  // Important : on filtre AUSSI par événement sélectionné !
  let pointsToFilter = selectedEventId ? filteredPoints : allPoints;
  
  // Filtrer par équipe si une équipe est sélectionnée
  if (selectedTeam) {
    // Récupérer les équipements assignés à cette équipe
    const teamPlannings = plannings.filter((p: any) => p.teamId === selectedTeam.id);
    const teamEquipmentIds = new Set(
      teamPlannings.flatMap((p: any) => 
        (p.actions || []).map((a: any) => a.equipmentId)
      )
    );
    
    // Filtrer les points qui ont au moins un équipement assigné à cette équipe
    pointsToFilter = pointsToFilter.filter((point: PointOfInterest) => {
      return point.equipments?.some((eq: any) => teamEquipmentIds.has(eq.id));
    });
  }
  
  const installPoints = filterInstallPoints(pointsToFilter);
  const removePoints = filterRemovePoints(pointsToFilter, events);

  const handleValidateInstall = async (pointId: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/points/${pointId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedInstall: "1982-03-20T00:00:00.000Z" }),
      });

      if (response.ok) {
        revalidator.revalidate();
      } else {
        alert("Erreur lors de la validation");
      }
    } catch (error) {
      console.error("Erreur:", error);
      alert("Erreur lors de la validation");
    }
  };

  const handleValidateRemove = async (pointId: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/points/${pointId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedRemove: "1982-03-20T00:00:00.000Z" }),
      });

      if (response.ok) {
        revalidator.revalidate();
      } else {
        alert("Erreur lors de la validation");
      }
    } catch (error) {
      console.error("Erreur:", error);
      alert("Erreur lors de la validation");
    }
  };

  const handleUpdateDates = async (
    pointId: number,
    expectedInstall?: string,
    expectedRemove?: string,
    address?: string,
  ) => {
    try {
      const response = await fetch(`${API_BASE_URL}/points/${pointId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedInstall, expectedRemove, address }),
      });

      if (response.ok) {
        window.location.reload();
      } else {
        alert("Erreur lors de la mise à jour");
      }
    } catch (error) {
      console.error("Erreur:", error);
      alert("Erreur lors de la mise à jour");
    }
  };

  const handleTeamChange = async (
    pointId: number,
    teamId: number | null,
    actionType: "install" | "remove",
  ) => {
    if (!teamId) return;

    try {
      // Récupérer les équipements du point
      const point = allPoints.find((p) => p.id === pointId);
      if (!point || !point.equipments) {
        alert("Point ou équipements introuvables");
        return;
      }

      // Préparer les données selon le type d'action
      const equipments = point.equipments.map((eq) => {
        const assignment: any = { equipmentId: eq.id };
        
        if (actionType === "install" && point.expectedInstall) {
          assignment.installAt = point.expectedInstall;
        } else if (actionType === "remove" && point.expectedRemove) {
          assignment.removeAt = point.expectedRemove;
        }
        
        return assignment;
      });

      // Assigner les équipements à l'équipe
      const response = await fetch(
        `${API_BASE_URL}/assignments/team/${teamId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ equipments }),
        },
      );

      if (response.ok) {
        alert(`Équipement(s) assigné(s) à l'équipe pour ${actionType === "install" ? "la pose" : "la dépose"}`);
        revalidator.revalidate();
      } else {
        const error = await response.json();
        alert(`Erreur: ${error.error || "Impossible d'assigner l'équipe"}`);
      }
    } catch (error) {
      console.error("Erreur:", error);
      alert("Erreur lors de l'assignation");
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
              teams={teams}
              selectedTeam={selectedTeam}
              onSelectTeam={setSelectedTeam}
            />
            <button
              type="button"
              onClick={async () => {
                const currentEvent = selectedEvent || events.find((ev) => ev.id === selectedEventId);
                if (!currentEvent) {
                  alert("Sélectionnez un événement avant d'exporter.");
                  return;
                }
                
                if (selectedTeam) {
                  // Export pour une équipe spécifique
                  const teamPlannings = plannings.filter(p => p.teamId === selectedTeam.id);
                  
                  if (teamPlannings.length === 0) {
                    alert(`Aucune intervention planifiée pour ${selectedTeam.name}`);
                    return;
                  }
                  
                  const allActions = teamPlannings.flatMap(p => p.actions || []);
                  
                  if (allActions.length === 0) {
                    alert(`Aucune action planifiée pour ${selectedTeam.name}`);
                    return;
                  }
                  
                  try {
                    await generatePlanningPDF({
                      event: currentEvent,
                      teamPlanning: {
                        teamId: selectedTeam.id,
                        teamName: selectedTeam.name,
                        actions: allActions,
                      },
                    });
                  } catch (error) {
                    console.error("Erreur lors de la génération du PDF", error);
                    alert("Impossible de générer le PDF");
                  }
                } else {
                  // Export pour toutes les équipes - générer un PDF par équipe
                  for (const team of teams) {
                    const teamPlannings = plannings.filter(p => p.teamId === team.id);
                    const allActions = teamPlannings.flatMap(p => p.actions || []);
                    
                    if (allActions.length > 0) {
                      try {
                        await generatePlanningPDF({
                          event: currentEvent,
                          teamPlanning: {
                            teamId: team.id,
                            teamName: team.name,
                            actions: allActions,
                          },
                        });
                      } catch (error) {
                        console.error(`Erreur lors de la génération du PDF pour ${team.name}`, error);
                      }
                    }
                  }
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
              Exporter en PDF
            </button>
          </div>

          {/* Grille trois colonnes : Sélecteur événement | Poses | Déposes */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "300px 1fr 1fr",
              gap: "2rem",
            }}
          >
            {/* Colonne Sélecteur d'événement */}
            <ItemSelector
              items={events}
              selectedItem={selectedEvent}
              onSelectItem={(event) => {
                setSelectedEvent(event);
                _setSelectedEventId(event ? event.id : null);
                if (typeof window !== "undefined") {
                  if (event) {
                    sessionStorage.setItem("selectedEventId", String(event.id));
                  } else {
                    sessionStorage.removeItem("selectedEventId");
                  }
                }
              }}
              onSelectPoint={(point) => {
                setSelectedPoint(point);
                setShowModal(true);
              }}
              getDaysUntil={getDaysUntil}
              getItemPoints={getEventPoints}
              getItemStatus={(event) => {
                const eventPoints = getEventPoints(event as Event);
                return getEventStatus(event as Event, eventPoints);
              }}
              filteredPoints={selectedEventId ? filteredPoints : undefined}
              headerTitle="Événements"
              mode="event"
            />

            {/* Colonne Poses */}
            <div>
              <div
                style={{
                  backgroundColor: "white",
                  borderRadius: "8px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    backgroundColor: "#C997EA",
                    padding: "1rem",
                    borderBottom: "1px solid #ddd",
                  }}
                >
                  <h2
                    style={{
                      margin: 0,
                      color: "#000",
                      fontSize: "1.25rem",
                      fontWeight: "600",
                    }}
                  >
                    À mettre en place
                  </h2>
                </div>
                <InstallList
                  installPoints={installPoints}
                  highlightedItem={highlightedItem}
                  expandedEquipments={expandedEquipments}
                  teams={teams}
                  getAssignedTeam={getAssignedTeam}
                  onPointClick={(point) => {
                    setSelectedPoint(point);
                    setShowModal(true);
                  }}
                  onHighlight={setHighlightedItem}
                  onToggleExpand={(pointId) => {
                    setExpandedEquipments((prev) => {
                      const newSet = new Set(prev);
                      if (newSet.has(pointId)) {
                        newSet.delete(pointId);
                      } else {
                        newSet.add(pointId);
                      }
                      return newSet;
                    });
                  }}
                  onValidate={handleValidateInstall}
                  onTeamChange={handleTeamChange}
                />
              </div>
            </div>

            {/* Colonne Déposes */}
            <div>
              <div
                style={{
                  backgroundColor: "white",
                  borderRadius: "8px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    backgroundColor: "#C997EA",
                    padding: "1rem",
                    borderBottom: "1px solid #ddd",
                  }}
                >
                  <h2
                    style={{
                      margin: 0,
                      color: "#000",
                      fontSize: "1.25rem",
                      fontWeight: "600",
                    }}
                  >
                    À retirer
                  </h2>
                </div>
                <RemoveList
                  removePoints={removePoints}
                  highlightedItem={highlightedItem}
                  expandedEquipments={expandedEquipments}
                  teams={teams}
                  getAssignedTeam={getAssignedTeam}
                  onPointClick={(point) => {
                    setSelectedPoint(point);
                    setShowModal(true);
                  }}
                  onHighlight={setHighlightedItem}
                  onToggleExpand={(pointId) => {
                    setExpandedEquipments((prev) => {
                      const newSet = new Set(prev);
                      if (newSet.has(pointId)) {
                        newSet.delete(pointId);
                      } else {
                        newSet.add(pointId);
                      }
                      return newSet;
                    });
                  }}
                  onValidate={handleValidateRemove}
                  onTeamChange={handleTeamChange}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {showModal && selectedPoint && (
        <InterventionModal
          point={selectedPoint}
          onClose={() => {
            setShowModal(false);
            setSelectedPoint(null);
          }}
          onSave={handleUpdateDates}
        />
      )}
    </>
  );
}
