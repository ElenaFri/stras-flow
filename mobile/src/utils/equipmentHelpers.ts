import { PlacedEquipment, ActionType } from "../types";

export interface EquipmentTimings {
  installAt: Date | null;
  removeAt: Date | null;
  installAction?: any;
  removeAction?: any;
}

export interface EquipmentActionInfo {
  type: "INSTALL" | "REMOVE" | null;
  date: Date | null;
  isUpcoming: boolean;
}

export interface ActionDisplayItem {
  id: string; // unique id pour la liste
  actionType: "INSTALL" | "REMOVE";
  date: Date;
  equipmentName: string;
  equipmentElements: number;
  equipment: PlacedEquipment;
  isUpcoming: boolean;
}

/**
 * Récupère les heures de pose et de dépose d'un équipement
 * Utilise d'abord directement installAt/removeAt, puis cherche dans les actions
 */
export const getEquipmentTimings = (equipment: PlacedEquipment): EquipmentTimings => {
  let installAt = equipment.installAt;
  let removeAt = equipment.removeAt;
  let installAction = null;
  let removeAction = null;

  // Si les dates ne sont pas sur l'équipement, on les cherche dans les actions
  if ((!installAt || !removeAt) && equipment.actions?.length > 0) {
    installAction = equipment.actions.find(action => action.type === ActionType.INSTALL);
    removeAction = equipment.actions.find(action => action.type === ActionType.REMOVE);

    if (installAction && !installAt) {
      installAt = installAction.at;
    }
    if (removeAction && !removeAt) {
      removeAt = removeAction.at;
    }
  }

  return { installAt, removeAt, installAction, removeAction };
};

/**
 * Récupère l'action pertinente à afficher (prochaine à faire ou dernière effectuée)
 */
export const getNextRelevantAction = (equipment: PlacedEquipment): EquipmentActionInfo => {
  const now = new Date();
  const timings = getEquipmentTimings(equipment);

  // Si pas de date, pas d'action à afficher
  if (!timings.installAt && !timings.removeAt) {
    return { type: null, date: null, isUpcoming: false };
  }

  // Si une dépose est prévue, l'afficher en priorité (action pertinente)
  if (timings.removeAt) {
    const removeDate = new Date(timings.removeAt);
    return {
      type: "REMOVE",
      date: removeDate,
      isUpcoming: removeDate > now,
    };
  }

  // Sinon afficher la pose
  if (timings.installAt) {
    const installDate = new Date(timings.installAt);
    return {
      type: "INSTALL",
      date: installDate,
      isUpcoming: installDate > now,
    };
  }

  return { type: null, date: null, isUpcoming: false };
};

/**
 * Formate les heures de pose et dépose pour l'affichage
 */
export const formatEquipmentTimings = (timings: EquipmentTimings): string => {
  const formatTime = (date: Date | null): string => {
    if (!date) return "Non défini";
    return new Date(date).toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };

  const installTime = formatTime(timings.installAt);
  const removeTime = formatTime(timings.removeAt);

  if (timings.installAt && timings.removeAt) {
    return `${installTime} → ${removeTime}`;
  } else if (timings.installAt) {
    return `Pose: ${installTime}`;
  } else if (timings.removeAt) {
    return `Dépose: ${removeTime}`;
  }
  return "Sans horaire";
};

/**
 * Formate la date et heure d'une action
 */
export const formatActionDateTime = (date: Date | null): string => {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
};

/**
 * Convertit une liste d'équipements en actions séparées (pose et dépose) triées chronologiquement
 */
export const getActionsFromEquipments = (
  equipments: PlacedEquipment[],
  tabFilter: "A faire" | "Historique"
): ActionDisplayItem[] => {
  const now = new Date();
  const actions: ActionDisplayItem[] = [];

  equipments.forEach((equipment) => {
    const timings = getEquipmentTimings(equipment);

    // Gérer l'action de POSE
    if (timings.installAt) {
      const installDate = new Date(timings.installAt);
      const isUpcoming = installDate > now;

      // Condition pour afficher : (à faire et futur) OU (historique et passé)
      const shouldDisplay =
        (tabFilter === "A faire" && isUpcoming) ||
        (tabFilter === "Historique" && !isUpcoming);

      if (shouldDisplay) {
        actions.push({
          id: `${equipment.id}-install`,
          actionType: "INSTALL",
          date: installDate,
          equipmentName: equipment.type.name,
          equipmentElements: equipment.elements,
          equipment,
          isUpcoming,
        });
      }
    }

    // Gérer l'action de DÉPOSE (indépendamment)
    if (timings.removeAt) {
      const removeDate = new Date(timings.removeAt);
      const isUpcoming = removeDate > now;

      // MÊME condition pour afficher
      const shouldDisplay =
        (tabFilter === "A faire" && isUpcoming) ||
        (tabFilter === "Historique" && !isUpcoming);

      if (shouldDisplay) {
        actions.push({
          id: `${equipment.id}-remove`,
          actionType: "REMOVE",
          date: removeDate,
          equipmentName: equipment.type.name,
          equipmentElements: equipment.elements,
          equipment,
          isUpcoming,
        });
      }
    }
  });

  // Trier par date
  actions.sort((a, b) => a.date.getTime() - b.date.getTime());

  return actions;
};

/**
 * Récupère une description simple de l'état de l'équipement
 */
export const getEquipmentStatus = (equipment: PlacedEquipment): string => {
  const timings = getEquipmentTimings(equipment);
  
  if (timings.removeAt) {
    return "Retiré";
  }
  if (timings.installAt) {
    return "Posé";
  }
  return "À prévoir";
};
