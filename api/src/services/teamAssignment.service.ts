import { PrismaClient, ActionType } from "@prisma/client";

const prisma = new PrismaClient();

export interface EquipmentAssignment {
  equipmentId: number;
  installAt?: Date;
  removeAt?: Date;
}

export interface TeamAssignmentInput {
  equipments: EquipmentAssignment[];
  route?: any; // GeoJSON route optionnelle
}

/**
 * Affecter plusieurs équipements à une équipe
 * Trouve ou crée un planning unique par équipe et ajoute les actions
 */
export async function assignEquipmentsToTeam(
  teamId: number,
  input: TeamAssignmentInput
) {
  // Vérifier que l'équipe existe
  const team = await prisma.team.findUnique({
    where: { id: teamId },
  });

  if (!team) {
    throw new Error("Team not found");
  }

  // Trouver ou créer un planning unique pour cette équipe
  let planning = await prisma.planning.findFirst({
    where: { teamId },
  });

  if (!planning) {
    planning = await prisma.planning.create({
      data: {
        teamId,
        route: input.route || null,
      },
    });
  } else if (input.route) {
    // Mettre à jour la route si fournie
    planning = await prisma.planning.update({
      where: { id: planning.id },
      data: { route: input.route },
    });
  }

  // Créer les actions pour chaque équipement
  const actions = [];
  for (const equipment of input.equipments) {
    // Vérifier que l'équipement existe
    const placedEquipment = await prisma.placedEquipment.findUnique({
      where: { id: equipment.equipmentId },
    });

    if (!placedEquipment) {
      // Rollback : supprimer le planning créé
      await prisma.planning.delete({ where: { id: planning.id } });
      throw new Error(`Equipment ${equipment.equipmentId} not found`);
    }

    // Action de pose (INSTALL)
    if (equipment.installAt) {
      const installAction = await prisma.action.create({
        data: {
          planningId: planning.id,
          equipmentId: equipment.equipmentId,
          type: ActionType.INSTALL,
          at: equipment.installAt,
        },
      });
      actions.push(installAction);
    }

    // Action de dépose (REMOVE)
    if (equipment.removeAt) {
      const removeAction = await prisma.action.create({
        data: {
          planningId: planning.id,
          equipmentId: equipment.equipmentId,
          type: ActionType.REMOVE,
          at: equipment.removeAt,
        },
      });
      actions.push(removeAction);
    }
  }

  // Retourner le planning avec toutes les actions créées
  return await prisma.planning.findUnique({
    where: { id: planning.id },
    include: {
      actions: {
        include: {
          equipment: {
            include: {
              type: true,
              event: true, 
            },
          },
        },
        orderBy: { at: "asc" },
      },
      team: {
        include: {
          users: true,
        },
      },
    },
  });
}

/**
 * Récupérer toutes les affectations d'une équipe
 */
export async function getTeamAssignments(teamId: number) {
  const plannings = await prisma.planning.findMany({
    where: { teamId },
    include: {
      actions: {
        include: {
          equipment: {
            include: {
              type: true,
              event: true, 
            },
          },
        },
        orderBy: { at: "asc" },
      },
      team: {
        include: {
          users: true,
        },
      },
    },
  });

  return plannings;
}

/**
 * Supprimer une affectation (planning et actions associées)
 */
export async function removeTeamAssignment(planningId: number) {
  await prisma.planning.delete({
    where: { id: planningId },
  });
}
