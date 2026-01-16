import { PrismaClient } from "@prisma/client";
import {
  PlanningCreateInput,
  PlanningUpdateInput,
} from "../schemas/planning.schema";

const prisma = new PrismaClient();

export const getPlanningsByTeam = (teamId: number) =>
  prisma.planning.findMany({
    where: { teamId },
    include: {
      actions: {
        include: { 
          equipment: {
            include: {
              type: true,
            },
          },
        },
        orderBy: { at: "asc" },
      },
    },
  });

export const getPlanningById = (id: number) =>
  prisma.planning.findUnique({
    where: { id },
    include: {
      team: true,
      actions: {
        include: { 
          equipment: {
            include: {
              type: true,
            },
          },
        },
        orderBy: { at: "asc" },
      },
    },
  });

export const createPlanning = async (data: PlanningCreateInput) => {
  const team = await prisma.team.findUnique({
    where: { id: data.teamId },
  });
  if (!team) throw new Error("Team not found");

  return prisma.planning.create({
    data: {
      teamId: data.teamId,
      route: data.route ?? null,
    },
  });
};

export const updatePlanning = async (
  id: number,
  data: PlanningUpdateInput
) => {
  const planning = await prisma.planning.findUnique({ where: { id } });
  if (!planning) throw new Error("Planning not found");

  return prisma.planning.update({
    where: { id },
    data: {
      ...(data.route !== undefined && { route: data.route }),
    },
  });
};

export const deletePlanning = async (id: number) => {
  const planning = await prisma.planning.findUnique({ where: { id } });
  if (!planning) throw new Error("Planning not found");

  return prisma.planning.delete({
    where: { id },
  });
};
