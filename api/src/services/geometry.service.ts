import { PrismaClient } from "@prisma/client";
import {
  GeometryCreateInput,
  GeometryUpdateInput,
} from "../schemas/geometry.schema";

const prisma = new PrismaClient();

export const getGeometriesByProject = (projectId: number) => {
  return prisma.geometry.findMany({
    where: { projectId },
    include: { project: true },
  });
};
export const createNewGeometry = async (data: GeometryCreateInput) => {
  const project = await prisma.project.findUnique({
    where: { id: data.projectId },
  });

  if (!project) {
    throw new Error("Project does not exist");
  }

  return prisma.geometry.create({
    data: {
      projectId: data.projectId,
      type: data.type,
      data: data.data,
    },
    include: { project: true },
  });
};

export const updateOneGeometry = async (
  id: number,
  data: GeometryUpdateInput
) => {
  const existing = await prisma.geometry.findUnique({
    where: { id },
    include: { project: true },
  });

  if (!existing) {
    throw new Error("Geometry not found");
  }

  // si projectId change ,vérifier que le nouveau projet existe
  if (data.projectId && data.projectId !== existing.projectId) {
    const newProject = await prisma.project.findUnique({
      where: { id: data.projectId },
    });
    if (!newProject) {
      throw new Error("New project does not exist");
    }
  }

  return prisma.geometry.update({
    where: { id },
    data: {
      ...(data.projectId !== undefined && { projectId: data.projectId }),
      ...(data.type !== undefined && { type: data.type }),
      ...(data.data !== undefined && { data: data.data }),
    },
    include: { project: true },
  });
};

export const deleteOneGeometry = async (id: number) => {
  const existing = await prisma.geometry.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new Error("Geometry not found");
  }

  const count = await prisma.geometry.count({
    where: { projectId: existing.projectId },
  });

  if (count <= 1) {
    throw new Error("Cannot delete the last geometry of a project");
  }

  return prisma.geometry.delete({
    where: { id },
  });
};
