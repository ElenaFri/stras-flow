// src/services/placedEquipment.service.ts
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
    include: { geometry: { include: { project: true } } },
  });
  if (!poi) throw new Error("Point of interest not found");
  if (!poi.geometry) throw new Error("POI must belong to a geometry");
  if (!poi.geometry.project)
    throw new Error("POI must belong to a project");

  return prisma.placedEquipment.create({
    data: {
      typeId: data.typeId,
      poiId: data.poiId,
      quantity: data.quantity,
      lat: data.lat,
      lon: data.lon,
    },
    include: { type: true, poi: true },
  });
};

export const updateEquip = async (
  id: number,
  data: PlacedEquipmentUpdateInput
) => {
  const exists = await prisma.placedEquipment.findUnique({
    where: { id },
    include: { poi: true },
  });

  if (!exists) throw new Error("Placed equipment not found");

  // Interdit de changer le POI
  if (data.poiId !== undefined) {
    throw new Error("Changing the POI of a placed equipment is not allowed");
  }

  // Vérifier type si modifié
  if (data.typeId !== undefined) {
    const type = await prisma.equipmentType.findUnique({
      where: { id: data.typeId },
    });
    if (!type) throw new Error("Equipment type not found");
  }

  return prisma.placedEquipment.update({
    where: { id },
    data: {
      ...(data.typeId !== undefined && { typeId: data.typeId }),
      ...(data.quantity !== undefined && { quantity: data.quantity }),
      ...(data.lat !== undefined && { lat: data.lat }),
      ...(data.lon !== undefined && { lon: data.lon }),
    },
    include: { type: true, poi: true },
  });
};

export const removeEquip = async (id: number) => {
  const exists = await prisma.placedEquipment.findUnique({ where: { id } });
  if (!exists) throw new Error("Placed equipment not found");

  return prisma.placedEquipment.delete({ where: { id } });
};
