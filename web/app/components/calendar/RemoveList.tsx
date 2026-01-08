// Composant pour la liste des déposes à effectuer

import type { PointOfInterest } from "~/types/calendar";
import { formatDateTime, isDateOverdue } from "~/utils/calendarFilters";

interface Team {
  id: number;
  name: string;
  eventId: number;
}

interface RemoveListProps {
  removePoints: PointOfInterest[];
  highlightedItem: { pointId: number; type: "install" | "remove" } | null;
  expandedEquipments: Set<number>;
  teams: Team[];
  getAssignedTeam: (equipmentId: number, actionType: "INSTALL" | "REMOVE") => number | null;
  onPointClick: (point: PointOfInterest) => void;
  onHighlight: (item: { pointId: number; type: "install" | "remove" } | null) => void;
  onToggleExpand: (pointId: number) => void;
  onValidate: (pointId: number) => void;
  onTeamChange: (pointId: number, teamId: number | null, actionType: "remove") => void;
}

export function RemoveList({
  removePoints,
  highlightedItem,
  expandedEquipments,
  teams,
  getAssignedTeam,
  onPointClick,
  onHighlight,
  onToggleExpand,
  onValidate,
  onTeamChange,
}: RemoveListProps) {
  if (removePoints.length === 0) {
    return (
      <div
        style={{
          padding: "2rem",
          textAlign: "center",
          color: "#666",
        }}
      >
        Aucune dépose prévue pour le moment
      </div>
    );
  }

  return (
    <div style={{ padding: "1rem" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        {removePoints.map((point) => {
          const isExpanded = expandedEquipments.has(point.id);
          const equipmentCount = point.equipments?.length || 0;
          
          return (
            <div
              key={point.id}
              style={{
                border:
                  highlightedItem?.pointId === point.id &&
                  highlightedItem?.type === "remove"
                    ? "2px solid #4CAF50"
                    : "1px solid #e0e0e0",
                borderRadius: "4px",
                overflow: "hidden",
                backgroundColor:
                  highlightedItem?.pointId === point.id &&
                  highlightedItem?.type === "remove"
                    ? "#f1f8f4"
                    : "white",
              }}
            >
              <div
                style={{
                  padding: "1rem",
                  display: "flex",
                  gap: "1rem",
                  alignItems: "flex-start",
                }}
              >
                <input
                  type="checkbox"
                  onChange={(e) => {
                    e.stopPropagation();
                    if (e.target.checked) {
                      onHighlight({
                        pointId: point.id,
                        type: "remove",
                      });
                      onValidate(point.id);
                    }
                  }}
                  onClick={() =>
                    onHighlight({
                      pointId: point.id,
                      type: "remove",
                    })
                  }
                  style={{
                    width: "20px",
                    height: "20px",
                    cursor: "pointer",
                    marginTop: "0.25rem",
                    flexShrink: 0,
                  }}
                />
                <div
                  style={{
                    flex: 1,
                    cursor: "pointer",
                  }}
                  onClick={() => onPointClick(point)}
                >
                  <div
                    style={{
                      fontWeight: 600,
                      color: "#000",
                      marginBottom: "0.25rem",
                      fontSize: "1rem",
                    }}
                  >
                    {point.name}
                  </div>
                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "#666",
                      marginBottom: "0.5rem",
                    }}
                  >
                    {point.address || "Adresse non renseignée"}
                  </div>
                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: isDateOverdue(point.expectedRemove!)
                        ? "rgba(255, 0, 0, 0.8)"
                        : "#000",
                      fontWeight: 500,
                    }}
                  >
                    {formatDateTime(point.expectedRemove!)}
                  </div>
                  {teams.length > 0 && (() => {
                    const firstEquipment = point.equipments?.[0];
                    const assignedTeamId = firstEquipment ? getAssignedTeam(firstEquipment.id, "REMOVE") : null;
                    const assignedTeam = assignedTeamId ? teams.find(t => t.id === assignedTeamId) : null;
                    
                    return (
                      <div style={{ marginTop: "0.5rem" }}>
                        {assignedTeam ? (
                          <div style={{ 
                            padding: "0.35rem",
                            backgroundColor: "#f0f0f0",
                            borderRadius: "4px",
                            fontSize: "0.85rem",
                            color: "#000",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center"
                          }}>
                            <span>✓ {assignedTeam.name}</span>
                          </div>
                        ) : (
                          <select
                            value=""
                            onChange={(e) => {
                              e.stopPropagation();
                              const teamId = e.target.value ? parseInt(e.target.value) : null;
                              onTeamChange(point.id, teamId, "remove");
                            }}
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              width: "100%",
                              padding: "0.35rem",
                              border: "1px solid #ddd",
                              borderRadius: "4px",
                              fontSize: "0.85rem",
                              color: "#666",
                              backgroundColor: "white",
                              cursor: "pointer",
                            }}
                          >
                            <option value="">Assigner à une équipe...</option>
                            {teams
                              .filter((team) => team.eventId === point.eventId)
                              .map((team) => (
                                <option key={team.id} value={team.id}>
                                  {team.name}
                                </option>
                              ))}
                          </select>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
              {equipmentCount > 0 && (
                <>
                  <div
                    style={{
                      padding: "0.5rem 1rem",
                      backgroundColor: "#f9f9f9",
                      borderTop: "1px solid #e0e0e0",
                      cursor: "pointer",
                      fontSize: "0.85rem",
                      color: "#000",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      const key = `remove-${point.id}` as any;
                      onToggleExpand(key);
                    }}
                  >
                    <span>
                      {equipmentCount} équipement
                      {equipmentCount > 1 ? "s" : ""}
                    </span>
                    <span>{isExpanded ? "▼" : "▶"}</span>
                  </div>
                  {isExpanded && (
                    <div
                      style={{
                        padding: "0.5rem 1rem",
                        backgroundColor: "#ffffff",
                        borderTop: "1px solid #e0e0e0",
                      }}
                    >
                      {point.equipments?.map((eq) => (
                        <div
                          key={eq.id}
                          style={{
                            fontSize: "0.8rem",
                            color: "#555",
                            padding: "0.25rem 0",
                          }}
                        >
                          • {eq.type.name} × {eq.elements}
                          {eq.elementLength
                            ? ` (${eq.elementLength}m)`
                            : ""}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default RemoveList;
