import { PrismaClient } from "@prisma/client";
import {
  POICreateInput,
  POIUpdateInput
} from "../schemas/pointOfInterest.schema";

const prisma = new PrismaClient();

export const getAllPoints = () => {
  return prisma.pointOfInterest.findMany({
    include: {
      equipments: { include: { type: true } },
      geometry: { include: { project: true } },
    },
  });
};


export const createPointInteret = async (data: POICreateInput) => {
  const geometry = await prisma.geometry.findUnique({
    where: { id: data.geometryId },
    include: { project: true },
  });

  if (!geometry) throw new Error("Geometry does not exist.");
  if (!geometry.project) throw new Error("Geometry must belong to a project.");

  return prisma.pointOfInterest.create({
    data: {
      name: data.name,
      address: data.address ?? null,
      lat: data.lat,
      lon: data.lon,
      comment: data.comment ?? null,
      photos: data.photos ?? [],
      orderIndex: data.orderIndex ?? null,
      geometryId: data.geometryId,
      expectedInstall: data.expectedInstall ? new Date(data.expectedInstall) : null,
      expectedRemove: data.expectedRemove ? new Date(data.expectedRemove) : null,
    },
    include: {
      geometry: { include: { project: true } },
      equipments: true,
    },
  });
};
export const updatePointInteret = async (id: number, data: POIUpdateInput) => {
  const existing = await prisma.pointOfInterest.findUnique({
    where: { id },
    include: { geometry: true },
  });

  if (!existing) throw new Error("Point of interest not found.");

  // Changement de geometry → vérifier règles métier
  if (data.geometryId !== undefined && data.geometryId !== existing.geometryId) {
    const newGeo = await prisma.geometry.findUnique({
      where: { id: data.geometryId },
      include: { project: true },
    });

    if (!newGeo) throw new Error("New geometry does not exist.");
    if (newGeo.projectId !== existing.geometry.projectId) {
      throw new Error("Cannot move POI to a geometry from another project.");
    }
  }

  return prisma.pointOfInterest.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.address !== undefined && { address: data.address }),
      ...(data.lat !== undefined && { lat: data.lat }),
      ...(data.lon !== undefined && { lon: data.lon }),
      ...(data.comment !== undefined && { comment: data.comment }),
      ...(data.photos !== undefined && { photos: data.photos }),
      ...(data.orderIndex !== undefined && { orderIndex: data.orderIndex }),
      ...(data.geometryId !== undefined && { geometryId: data.geometryId }),

      ...(data.expectedInstall !== undefined && {
        expectedInstall: data.expectedInstall
          ? new Date(data.expectedInstall)
          : null,
      }),
      ...(data.expectedRemove !== undefined && {
        expectedRemove: data.expectedRemove
          ? new Date(data.expectedRemove)
          : null,
      }),
    },
    include: {
      equipments: { include: { type: true } },
      geometry: { include: { project: true } },
    },
  });
};

export const getInstallOrder = () => {
  return prisma.pointOfInterest.findMany({
    where: { expectedInstall: { not: null } },
    orderBy: { expectedInstall: "asc" },
    include: { equipments: { include: { type: true } } },
  });
};

export const getRemoveOrder = () => {
  return prisma.pointOfInterest.findMany({
    where: { expectedRemove: { not: null } },
    orderBy: { expectedRemove: "asc" },
    include: { equipments: { include: { type: true } } },
  });
};

export const removePointInteret = async (id: number) => {
  const exists = await prisma.pointOfInterest.findUnique({ where: { id } });
  if (!exists) throw new Error("Point of interest not found.");

  return prisma.pointOfInterest.delete({
    where: { id },
  });
};
