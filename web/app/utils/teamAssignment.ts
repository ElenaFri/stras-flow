import { API_BASE_URL } from "~/components/map/constants";

interface Planning {
  id: number;
  teamId: number;
  actions?: Array<{
    id: number;
    equipmentId: number;
    type: "INSTALL" | "REMOVE";
    at: string;
  }>;
}

/**
 * Assigne un équipement à une équipe pour une action spécifique.
 * Si l'équipement est déjà assigné à une autre équipe pour cette action,
 * l'ancienne assignation est supprimée avant de créer la nouvelle.
 */
export async function assignEquipmentToTeam(
  equipmentId: number,
  teamId: number,
  actionType: "INSTALL" | "REMOVE",
  dateTime: string,
  plannings: Planning[]
): Promise<{ success: boolean; error?: string }> {
  try {
    // Trouver si l'équipement a déjà une action du même type assignée
    let existingActionId: number | null = null;
    let existingPlanningId: number | null = null;

    for (const planning of plannings) {
      const action = planning.actions?.find(
        (a) => a.equipmentId === equipmentId && a.type === actionType
      );
      if (action) {
        existingActionId = action.id;
        existingPlanningId = planning.id;
        break;
      }
    }

    // Si une action existe déjà, la supprimer d'abord
    if (existingActionId && existingPlanningId) {
      const deleteResponse = await fetch(
        `${API_BASE_URL}/actions/${existingActionId}`,
        {
          method: "DELETE",
        }
      );

      if (!deleteResponse.ok) {
        return {
          success: false,
          error: "Erreur lors de la désassignation de l'équipe précédente",
        };
      }
    }

    // Créer la nouvelle assignation
    const assignment: { 
      equipmentId: number; 
      installAt?: string; 
      removeAt?: string; 
    } = { equipmentId };

    if (actionType === "INSTALL") {
      assignment.installAt = dateTime;
    } else {
      assignment.removeAt = dateTime;
    }

    const response = await fetch(
      `${API_BASE_URL}/assignments/team/${teamId}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ equipments: [assignment] }),
      }
    );

    if (response.ok) {
      return { success: true };
    } else {
      const error = await response.json();
      return {
        success: false,
        error: error.error || "Impossible d'assigner l'équipe",
      };
    }
  } catch (error) {
    console.error("Erreur lors de l'assignation:", error);
    return {
      success: false,
      error: "Erreur lors de l'assignation",
    };
  }
}
