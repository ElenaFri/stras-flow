import { PrismaClient } from "@prisma/client";
import {
  POICreateInput,
  POIUpdateInput,
} from "../schemas/pointOfInterest.schema";

const prisma = new PrismaClient();

export const getAllPoints = () => {
  return prisma.pointOfInterest.findMany({
    include: {
      equipments: { include: { type: true } },
      geometry: { include: { event: true } },
      event: true,
    },
  });
};

export const getPointsByEvent = (eventId: number) => {
  return prisma.pointOfInterest.findMany({
    where: { eventId },
    include: {
      equipments: { include: { type: true } },
    },
  });
};

export const createPoint = async (data: POICreateInput) => {
  const event = await prisma.event.findUnique({
    where: { id: data.eventId },
  });
  if (!event) throw new Error("Event does not exist");

  if (data.geometryId !== null && data.geometryId !== undefined) {
    const geo = await prisma.geometry.findUnique({
      where: { id: data.geometryId },
    });
    if (!geo || geo.eventId !== data.eventId) {
      throw new Error("Geometry does not belong to this event");
    }
  }

  return prisma.pointOfInterest.create({
    data: {
      name: data.name,
      address: data.address ?? null,
      lat: data.lat,
      lon: data.lon,
      comment: data.comment ?? null,
      photos: data.photos ?? [],
      orderIndex: data.orderIndex ?? null,
      geometryId: data.geometryId ?? null,
      eventId: data.eventId,
      expectedInstall: data.expectedInstall ?? null,
      expectedRemove: data.expectedRemove ?? null,
    },
    include: {
      equipments: true,
    },
  });
};

export const updatePoint = async (id: number, data: POIUpdateInput) => {
  const existing = await prisma.pointOfInterest.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new Error("POI not found");
  }

  if (data.geometryId !== undefined && data.geometryId !== null) {
    const geo = await prisma.geometry.findUnique({
      where: { id: data.geometryId },
    });
    if (!geo || geo.eventId !== existing.eventId) {
      throw new Error("Geometry does not belong to this event");
    }
  }

  const newExpectedInstall =
    data.expectedInstall ?? existing.expectedInstall;

  const newExpectedRemove =
    data.expectedRemove ?? existing.expectedRemove;

  if (
    newExpectedInstall &&
    newExpectedRemove &&
    newExpectedRemove <= newExpectedInstall
  ) {
    throw new Error("expectedRemove must be after expectedInstall");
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
        expectedInstall: data.expectedInstall,
      }),
      ...(data.expectedRemove !== undefined && {
        expectedRemove: data.expectedRemove,
      }),
      ...(data.status !== undefined && { status: data.status }), 
    },
    include: {
      equipments: true,
    },
  });
  
};


export const getInstallOrder = (eventId: number) => {
  return prisma.pointOfInterest.findMany({
    where: {
      eventId,
      expectedInstall: { not: null },
    },
    orderBy: { expectedInstall: "asc" },
  });
};

export const getRemoveOrder = (eventId: number) => {
  return prisma.pointOfInterest.findMany({
    where: {
      eventId,
      expectedRemove: { not: null },
    },
    orderBy: { expectedRemove: "asc" },
  });
};

export const deletePoint = async (id: number) => {
  const exists = await prisma.pointOfInterest.findUnique({
    where: { id },
  });
  if (!exists) throw new Error("POI not found");

  return prisma.pointOfInterest.delete({
    where: { id },
  });
};
