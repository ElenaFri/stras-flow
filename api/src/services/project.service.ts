import { PrismaClient } from "@prisma/client";
import {
  ProjectCreateInput,
  ProjectUpdateInput,
} from "../schemas/project.schema";

const prisma = new PrismaClient();

export const getAllProjects = () => {
  return prisma.project.findMany({
    orderBy: { date: "asc" },
    include: { teams: true, geometries: true },
  });
};

export const createProject = (data: ProjectCreateInput) => {
  const { name, date, startDate, endDate, firstGeometry, description } = data;

  return prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        name,
        date: new Date(date),
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        description: description || null,  
      },
    });

    await tx.geometry.create({
      data: {
        type: firstGeometry.type,
        data: firstGeometry.data,
        projectId: project.id,
      },
    });

    return tx.project.findUnique({
      where: { id: project.id },
      include: { teams: true, geometries: true },
    });
  });
};


export const getProjectById = (id: number) => {
  return prisma.project.findUnique({
    where: { id },
    include: {
      teams: {
        include: {
          users: true
        }
      },
      geometries: {
        include: {
          points: {
            include: {
              equipments: { include: { type: true } },
              geometry: true,
            },
          },
        },
      },
    },
  });
};

export const updateProject = (id: number, data: ProjectUpdateInput) => {
  return prisma.project.update({
    where: { id },
    data: {
      name: data.name,
      endDate: data.endDate ? new Date(data.endDate) : undefined,
      description: data.description ?? undefined, // 👈 AJOUT
    },
  });
};


export const deleteProject = (id: number) => {
  return prisma.project.delete({
    where: { id },
  });
};
export const assignTeamsToProject = async (
  projectId: number,
  teamIds: number[]
) => {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) throw new Error("Project not found");

  const count = await prisma.team.count({
    where: { id: { in: teamIds } },
  });
  if (count !== teamIds.length) {
    throw new Error("Some teams do not exist");
  }

  return prisma.project.update({
    where: { id: projectId },
    data: {
      teams: { connect: teamIds.map((id) => ({ id })) },
    },
    include: { teams: true },
  });
};

export const removeTeamFromProject = async (
  projectId: number,
  teamId: number
) => {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) throw new Error("Project not found");

  return prisma.project.update({
    where: { id: projectId },
    data: {
      teams: { disconnect: { id: teamId } },
    },
    include: { teams: true },
  });
};