import { PrismaClient } from "@prisma/client";
import { ActionCreateInput, ActionUpdateInput } from "../schemas/action.schema";

const prisma = new PrismaClient();

const ONE_HOUR_MS = 60 * 60 * 1000;

const conflictWindow = (at: Date) => ({
  gte: new Date(at.getTime() - ONE_HOUR_MS),
  lte: new Date(at.getTime() + ONE_HOUR_MS),
});

export const getActionsByPlanning = (planningId: number) =>
  prisma.action.findMany({
    where: { planningId },
    orderBy: { at: "asc" },
    include: { equipment: true },
  });

export const getActionById = (id: number) =>
  prisma.action.findUnique({
    where: { id },
    include: { equipment: true, planning: true },
  });

export const createAction = async (data: ActionCreateInput) => {
  const planning = await prisma.planning.findUnique({
    where: { id: data.planningId },
    include: {
      team: {
        include: {
          event: true,
          users: { select: { id: true } },
        },
      },
    },
  });
  if (!planning) throw new Error("Planning not found");

  const equipment = await prisma.placedEquipment.findUnique({
    where: { id: data.equipmentId },
  });
  if (!equipment) throw new Error("Placed equipment not found");
  if (equipment.eventId !== planning.team.eventId) {
    throw new Error("Equipment and planning must belong to the same event");
  }

  const teamId = planning.teamId;
  const memberIds = planning.team.users.map((u) => u.id);

  return prisma.$transaction(async (tx) => {
    if (memberIds.length > 0) {
      const conflict = await tx.action.findFirst({
        where: {
          at: conflictWindow(data.at),
          planning: {
            teamId: { not: teamId }, // autre team
            team: {
              users: {
                some: { id: { in: memberIds } }, // user en commun
              },
            },
          },
        },
        select: { id: true },
      });

      if (conflict) {
        throw new Error(
          "One or more team members are already booked within 1 hour in another team"
        );
      }
    }

    return tx.action.create({
      data: {
        planningId: data.planningId,
        equipmentId: data.equipmentId,
        type: data.type,
        at: data.at,
      },
    });
  });
};

export const updateAction = async (id: number, data: ActionUpdateInput) => {
  const existing = await prisma.action.findUnique({
    where: { id },
    include: {
      planning: {
        include: {
          team: { include: { users: { select: { id: true } } } },
        },
      },
    },
  });
  if (!existing) throw new Error("Action not found");

  const newAt = data.at ?? existing.at;
  const teamId = existing.planning.teamId;
  const memberIds = existing.planning.team.users.map((u) => u.id);

  return prisma.$transaction(async (tx) => {
    if (data.at !== undefined && memberIds.length > 0) {
      const conflict = await tx.action.findFirst({
        where: {
          id: { not: id }, // exclure l'action courante
          at: conflictWindow(newAt),
          planning: {
            teamId: { not: teamId }, // autre team
            team: {
              users: { some: { id: { in: memberIds } } },
            },
          },
        },
        select: { id: true },
      });

      if (conflict) {
        throw new Error(
          "One or more team members are already booked within 1 hour in another team"
        );
      }
    }

    return tx.action.update({
      where: { id },
      data: {
        ...(data.type !== undefined && { type: data.type }),
        ...(data.at !== undefined && { at: data.at }),
      },
    });
  });
};

export const deleteAction = async (id: number) => {
  const existing = await prisma.action.findUnique({ where: { id } });
  if (!existing) throw new Error("Action not found");

  return prisma.action.delete({ where: { id } });
};
