import { PrismaClient } from "@prisma/client";
import {
  GeometryCreateInput,
  GeometryUpdateInput,
} from "../schemas/geometry.schema";

const prisma = new PrismaClient();

export const getGeometriesByEvent = (eventId: number) => {
  return prisma.geometry.findMany({
    where: { eventId },
    orderBy: { id: "asc" },
  });
};

export const createGeometry = async (data: GeometryCreateInput) => {
  const event = await prisma.event.findUnique({
    where: { id: data.eventId },
  });

  if (!event) {
    throw new Error("Event does not exist");
  }

  return prisma.geometry.create({
    data: {
      eventId: data.eventId,
      type: data.type,
      name: data.name,
      color: data.color,
      coordinates: data.coordinates,
      startTime: data.startTime,
      speedMin: data.speedMin,
      speedMax: data.speedMax,
    },
  });
};

export const updateGeometry = async (id: number, data: GeometryUpdateInput) => {
  const existing = await prisma.geometry.findUnique({ where: { id } });
  if (!existing) throw new Error("Geometry not found");

  const wantsParcoursFields =
    data.startTime !== undefined ||
    data.speedMin !== undefined ||
    data.speedMax !== undefined;

  if (existing.type !== "PARCOURS" && wantsParcoursFields) {
    throw new Error("startTime/speedMin/speedMax are only allowed for PARCOURS");
  }

  const finalSpeedMin = data.speedMin !== undefined ? data.speedMin : existing.speedMin;
const finalSpeedMax = data.speedMax !== undefined ? data.speedMax : existing.speedMax;

  if (
    finalSpeedMin !== null &&
    finalSpeedMax !== null &&
    finalSpeedMin !== undefined &&
    finalSpeedMax !== undefined &&
    finalSpeedMin > finalSpeedMax
  ) {
    throw new Error("speedMin must be <= speedMax");
  }

  return prisma.geometry.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.color !== undefined && { color: data.color }),
      ...(data.startTime !== undefined && { startTime: data.startTime }),
      ...(data.speedMin !== undefined && { speedMin: data.speedMin }),
      ...(data.speedMax !== undefined && { speedMax: data.speedMax }),
    },
  });
};



export const deleteGeometry = async (id: number) => {
  return prisma.$transaction(async (tx) => {
    // détacher les POI
    await tx.pointOfInterest.updateMany({
      where: { geometryId: id },
      data: { geometryId: null },
    });

    return tx.geometry.delete({
      where: { id },
    });
  });
};
