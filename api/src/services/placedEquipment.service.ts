import { PrismaClient } from "@prisma/client";
import {
  PlacedEquipmentCreateInput,
  PlacedEquipmentUpdateInput,
} from "../schemas/placedEquipment.schema";

const prisma = new PrismaClient();

export const getAllEquip = () =>
  prisma.placedEquipment.findMany({
    include: { type: true, poi: true },
  });

export const createEquip = async (data: PlacedEquipmentCreateInput) => {
  const type = await prisma.equipmentType.findUnique({
    where: { id: data.typeId },
  });
  if (!type) throw new Error("Equipment type not found");

  const poi = await prisma.pointOfInterest.findUnique({
    where: { id: data.poiId },
  });
  if (!poi) throw new Error("POI not found");

  const finalLat =
    (data as any).lat !== undefined && (data as any).lat !== null
      ? (data as any).lat
      : poi.lat;

  const finalLon =
    (data as any).lon !== undefined && (data as any).lon !== null
      ? (data as any).lon
      : poi.lon;

  return prisma.placedEquipment.create({
    data: {
      typeId: data.typeId,
      poiId: data.poiId,
      eventId: poi.eventId, 

      elements: data.elements,
      elementLength: data.elementLength ?? null,

      lat: finalLat,
      lon: finalLon,

      installAt: data.installAt ?? null,
      removeAt: data.removeAt ?? null,
    },
    include: { type: true, poi: true },
  });
};

export const updateEquip = async (id: number, data: PlacedEquipmentUpdateInput) => {
  const exists = await prisma.placedEquipment.findUnique({ where: { id } });
  if (!exists) throw new Error("Placed equipment not found");

  const newInstall = data.installAt ?? exists.installAt;
  const newRemove = data.removeAt ?? exists.removeAt;

  if (newInstall && newRemove && newRemove <= newInstall) {
    throw new Error("removeAt must be after installAt");
  }

  return prisma.placedEquipment.update({
    where: { id },
    data: {
      ...(data.typeId !== undefined && { typeId: data.typeId }),
      ...(data.elements !== undefined && { elements: data.elements }),
      ...(data.elementLength !== undefined && { elementLength: data.elementLength }),
      ...(data.lat !== undefined && { lat: data.lat }),
      ...(data.lon !== undefined && { lon: data.lon }),
      ...(data.installAt !== undefined && { installAt: data.installAt }),
      ...(data.removeAt !== undefined && { removeAt: data.removeAt }),
    },
    include: { type: true, poi: true },
  });
};

export const removeEquip = async (id: number) => {
  const exists = await prisma.placedEquipment.findUnique({ where: { id } });
  if (!exists) throw new Error("Placed equipment not found");

  return prisma.placedEquipment.delete({ where: { id } });
};
