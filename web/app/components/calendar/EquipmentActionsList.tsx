// Composant pour afficher les équipements à poser et retirer avec assignation d'équipe

import { useState } from "react";

interface Equipment {
  id: number;
  typeId: number;
  eventId: number;
  elements: number;
  elementLength: number | null;
  lat: number;
  lon: number;
  geometry: any;
  installAt: string | null;
  removeAt: string | null;
  comment: string | null;
  type: {
    id: number;
    name: string;
    description: string | null;
  };
}

interface Team {
  id: number;
  name: string;
  eventId: number;
}

interface Action {
  id: number;
  planningId: number;
  equipmentId: number;
  type: "INSTALL" | "REMOVE";
  at: string;
}

interface Planning {
  id: number;
  teamId: number;
  actions: Action[];
}

interface EquipmentActionsListProps {
  equipments: Equipment[];
  teams: Team[];
  plannings: Planning[];
  onTeamAssign: (equipmentId: number, teamId: number, actionType: "INSTALL" | "REMOVE", dateTime: string) => Promise<void>;
  onHoverEquipment: (equipment: Equipment | null) => void;
}

export function EquipmentActionsList({
  equipments,
  teams,
  plannings,
  onTeamAssign,
  onHoverEquipment,
}: EquipmentActionsListProps) {
  const [localErrors, setLocalErrors] = useState<Record<number, string>>({});

  // Récupérer l'équipe assignée pour un équipement et un type d'action
  const getAssignedTeam = (equipmentId: number, actionType: "INSTALL" | "REMOVE"): Team | null => {
    for (const planning of plannings) {
      const action = planning.actions?.find(
        (a) => a.equipmentId === equipmentId && a.type === actionType
      );
      if (action) {
        return teams.find((t) => t.id === planning.teamId) || null;
      }
    }
    return null;
  };

  // Vérifier si une équipe est déjà assignée à un autre équipement au même endroit et même heure
  const checkTeamConflict = (
    teamId: number,
    equipmentId: number,
    lat: number,
    lon: number,
    dateTime: string,
    actionType: "INSTALL" | "REMOVE"
  ): string | null => {
    const targetDate = new Date(dateTime);
    
    for (const planning of plannings) {
      if (planning.teamId !== teamId) continue;

      for (const action of planning.actions || []) {
        if (action.equipmentId === equipmentId) continue;
        if (action.type !== actionType) continue;

        const actionDate = new Date(action.at);
        const timeDiff = Math.abs(targetDate.getTime() - actionDate.getTime());
        const hoursDiff = timeDiff / (1000 * 60 * 60);

        // Vérifier si c'est dans un intervalle de 1 heure
        if (hoursDiff < 1) {
          const conflictEquipment = equipments.find((e) => e.id === action.equipmentId);
          if (conflictEquipment) {
            // Vérifier si c'est au même endroit (tolérance de 10 mètres environ)
            const distance = Math.sqrt(
              Math.pow((conflictEquipment.lat - lat) * 111000, 2) +
              Math.pow((conflictEquipment.lon - lon) * 111000, 2)
            );
            
            if (distance < 10) {
              return `Cette équipe est occupée`;
            }
          }
        }
      }
    }
    return null;
  };

  // Filtrer les équipements à installer
  const installEquipments = equipments.filter((eq) => eq.installAt);
  
  // Filtrer les équipements à retirer
  const removeEquipments = equipments.filter((eq) => eq.removeAt);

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

  const handleTeamChange = async (
    equipment: Equipment,
    teamId: number,
    actionType: "INSTALL" | "REMOVE"
  ) => {
    const dateTime = actionType === "INSTALL" ? equipment.installAt! : equipment.removeAt!;
    
    // Vérifier les conflits
    const conflictError = checkTeamConflict(
      teamId,
      equipment.id,
      equipment.lat,
      equipment.lon,
      dateTime,
      actionType
    );

    if (conflictError) {
      setLocalErrors({ ...localErrors, [equipment.id]: conflictError });
      return;
    }

    // Effacer l'erreur si elle existait
    if (localErrors[equipment.id]) {
      const newErrors = { ...localErrors };
      delete newErrors[equipment.id];
      setLocalErrors(newErrors);
    }

    await onTeamAssign(equipment.id, teamId, actionType, dateTime);
  };

  const renderEquipmentList = (equipmentList: Equipment[], actionType: "INSTALL" | "REMOVE") => {
    if (equipmentList.length === 0) {
      return (
        <div style={{ padding: "2rem", textAlign: "center", color: "#666" }}>
          Aucun équipement {actionType === "INSTALL" ? "à installer" : "à retirer"}
        </div>
      );
    }

    // Trier par ordre chronologique
    const sortedList = [...equipmentList].sort((a, b) => {
      const dateA = new Date(actionType === "INSTALL" ? a.installAt! : a.removeAt!);
      const dateB = new Date(actionType === "INSTALL" ? b.installAt! : b.removeAt!);
      return dateA.getTime() - dateB.getTime();
    });

    return (
      <div style={{ padding: "1rem" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {sortedList.map((equipment) => {
            const assignedTeam = getAssignedTeam(equipment.id, actionType);
            const dateTime = actionType === "INSTALL" ? equipment.installAt! : equipment.removeAt!;
            const error = localErrors[equipment.id];

            // Récupérer l'adresse depuis la géométrie si disponible
            let address = "Adresse non renseignée";
            if (equipment.geometry && equipment.geometry.address) {
              address = equipment.geometry.address;
            }

            return (
              <div
                key={equipment.id}
                onMouseEnter={() => onHoverEquipment(equipment)}
                onMouseLeave={() => onHoverEquipment(null)}
                style={{
                  border: "1px solid #e0e0e0",
                  borderRadius: "4px",
                  padding: "1rem",
                  backgroundColor: "white",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                <div style={{ fontWeight: 600, color: "#000", marginBottom: "0.5rem" }}>
                  {equipment.type.name} × {equipment.elements}
                  {equipment.elementLength ? ` (${equipment.elementLength}m)` : ""}
                </div>
                
                <div 
                  style={{ 
                    fontSize: "0.85rem", 
                    color: address === "Adresse non renseignée" ? "#999" : "#666",
                    marginBottom: "0.5rem",
                    fontStyle: address === "Adresse non renseignée" ? "italic" : "normal",
                    cursor: "pointer",
                    textDecoration: address === "Adresse non renseignée" ? "underline" : "none"
                  }}
                  onClick={() => {
                    const newAddress = prompt("Saisir l'adresse :", address === "Adresse non renseignée" ? "" : address);
                    if (newAddress !== null && newAddress.trim() !== "") {
                      // TODO: Implémenter la mise à jour de l'adresse via API
                      console.log("Nouvelle adresse:", newAddress);
                    }
                  }}
                >
                  {address}
                </div>
                
                <div style={{ fontSize: "0.85rem", color: "#999", marginBottom: "0.5rem" }}>
                  Lat: {equipment.lat.toFixed(6)}, Lon: {equipment.lon.toFixed(6)}
                </div>
                
                <div style={{ fontSize: "0.85rem", color: "#8A33A6", fontWeight: 500, marginBottom: "0.75rem" }}>
                  {formatDateTime(dateTime)}
                </div>

                {equipment.comment && (
                  <div style={{ fontSize: "0.85rem", color: "#666", marginBottom: "0.75rem", fontStyle: "italic" }}>
                    {equipment.comment}
                  </div>
                )}

                {error && (
                  <div style={{
                    padding: "0.5rem",
                    backgroundColor: "#fee",
                    color: "#c00",
                    borderRadius: "4px",
                    fontSize: "0.85rem",
                    marginBottom: "0.75rem"
                  }}>
                    {error}
                  </div>
                )}

                <div>
                  {assignedTeam ? (
                    <div style={{
                      display: "flex",
                      gap: "0.5rem",
                      alignItems: "center"
                    }}>
                      <select
                        value={assignedTeam.id}
                        onChange={(e) => {
                          const teamId = e.target.value ? parseInt(e.target.value) : null;
                          if (teamId && teamId !== assignedTeam.id) {
                            handleTeamChange(equipment, teamId, actionType);
                          }
                        }}
                        style={{
                          flex: 1,
                          padding: "0.5rem",
                          border: "1px solid #ddd",
                          borderRadius: "4px",
                          fontSize: "0.85rem",
                          color: "#000",
                          backgroundColor: "#f0f0f0",
                          cursor: "pointer",
                        }}
                      >
                        {teams
                          .filter((team) => team.eventId === equipment.eventId)
                          .map((team) => (
                            <option key={team.id} value={team.id}>
                              {team.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  ) : (
                    <select
                      value=""
                      onChange={(e) => {
                        const teamId = e.target.value ? parseInt(e.target.value) : null;
                        if (teamId) {
                          handleTeamChange(equipment, teamId, actionType);
                        }
                      }}
                      style={{
                        width: "100%",
                        padding: "0.5rem",
                        border: error ? "2px solid #c00" : "1px solid #ddd",
                        borderRadius: "4px",
                        fontSize: "0.85rem",
                        color: "#666",
                        backgroundColor: "white",
                        cursor: "pointer",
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
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem" }}>
      {/* Colonne Poses */}
      <div>
        <div style={{ backgroundColor: "white", borderRadius: "8px", overflow: "hidden" }}>
          <div style={{
            backgroundColor: "#C997EA",
            padding: "1rem",
            borderBottom: "1px solid #ddd",
          }}>
            <h2 style={{ margin: 0, color: "#000", fontSize: "1.25rem", fontWeight: "600" }}>
              À mettre en place ({installEquipments.length})
            </h2>
          </div>
          {renderEquipmentList(installEquipments, "INSTALL")}
        </div>
      </div>

      {/* Colonne Déposes */}
      <div>
        <div style={{ backgroundColor: "white", borderRadius: "8px", overflow: "hidden" }}>
          <div style={{
            backgroundColor: "#C997EA",
            padding: "1rem",
            borderBottom: "1px solid #ddd",
          }}>
            <h2 style={{ margin: 0, color: "#000", fontSize: "1.25rem", fontWeight: "600" }}>
              À retirer ({removeEquipments.length})
            </h2>
          </div>
          {renderEquipmentList(removeEquipments, "REMOVE")}
        </div>
      </div>
    </div>
  );
}

export default EquipmentActionsList;
