import { useState } from "react";
import { redirect, useNavigate, useRevalidator } from "react-router";
import { generatePlanningPDF } from "~/components/export/GeneratePDFPlanign";
import { SideMenu } from "~/components/map/SideMenu";
import { API_BASE_URL } from "~/components/map/constants";
import { InterventionModal } from "~/components/intervention/InterventionModal";
import { ItemSelector } from "~/components/intervention/ItemSelector";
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
  const [eventsResponse, pointsResponse, equipmentsResponse] =
    await Promise.all([
      fetch(`${API_BASE_URL}/events`),
      fetch(`${API_BASE_URL}/points`),
      fetch(`${API_BASE_URL}/equipments`),
    ]);

  if (!eventsResponse.ok || !pointsResponse.ok || !equipmentsResponse.ok) {
    throw new Error("Erreur lors du chargement des données");
  }

  const events: Event[] = await eventsResponse.json();
  const allPoints: PointOfInterest[] = await pointsResponse.json();
  const equipments = await equipmentsResponse.json();

  // Associer les équipements aux points
  allPoints.forEach((point) => {
    point.equipments = equipments.filter((eq: any) => eq.poiId === point.id);
  });

  return { events, allPoints };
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
  loaderData: { events: Event[]; allPoints: PointOfInterest[] };
}) {
  const { events, allPoints } = loaderData;
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<PointOfInterest | null>(
    null,
  );
  const [showModal, setShowModal] = useState(false);
  const [expandedEquipments, setExpandedEquipments] = useState<Set<number>>(
    new Set(),
  );
  const [isMenuExpanded, setIsMenuExpanded] = useState(false);
  const [highlightedItem, setHighlightedItem] = useState<HighlightedItem | null>(null);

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
  const pointsToFilter = selectedEventId ? filteredPoints : allPoints;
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
  ) => {
    try {
      const response = await fetch(`${API_BASE_URL}/points/${pointId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expectedInstall, expectedRemove }),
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

  return (
    <>
      <EventHeader
        color="violet"
        isMenuExpanded={isMenuExpanded}
        offsetFromMenu={20}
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
            Plannings
          </h1>
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "1.5rem" }}>
            <button
              type="button"
              onClick={async () => {
                const currentEvent = selectedEvent || events.find((ev) => ev.id === selectedEventId);
                if (!currentEvent) {
                  alert("Sélectionnez un événement avant d'exporter.");
                  return;
                }
                try {
                  await generatePlanningPDF({
                    event: currentEvent,
                    installPoints,
                    removePoints,
                  });
                } catch (error) {
                  console.error("Erreur lors de la génération du PDF", error);
                  alert("Impossible de générer le PDF");
                }
              }}
              style={{
                backgroundColor: "#4CAF50",
                color: "white",
                border: "none",
                padding: "0.75rem 1.25rem",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: 600,
                boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
              }}
            >
              Exporter le planning en PDF
            </button>
          </div>

          {/* Grille trois colonnes : Sélecteur | Poses | Déposes */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "400px 1fr 1fr",
              gap: "3rem",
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
                  expandedEquipments={expandedEquipments}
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
