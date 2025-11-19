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
  let typeId = data.typeId;

  // Si typeName est fourni, trouver le type correspondant
  if (data.typeName && !typeId) {
    const type = await prisma.equipmentType.findUnique({
      where: { name: data.typeName },
    });
    if (!type) {
      throw new Error(`Equipment type '${data.typeName}' not found`);
    }
    typeId = type.id;
  }

  if (!typeId) {
    throw new Error("Either typeId or typeName must be provided");
  }

  // poiId est obligatoire
  if (!data.poiId) {
    throw new Error("poiId is required");
  }

  // Vérifier que le typeId (le vrai !) existe
  const type = await prisma.equipmentType.findUnique({
    where: { id: typeId },
  });
  if (!type) throw new Error("Equipment type not found");

  // Vérifier que le POI existe
  const poi = await prisma.pointOfInterest.findUnique({
    where: { id: data.poiId },
  });
  if (!poi) throw new Error("Point of interest not found");

  // Création de l'équipement placé
  return prisma.placedEquipment.create({
    data: {
      typeId,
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
  const exists = await prisma.placedEquipment.findUnique({ where: { id } });
  if (!exists) throw new Error("Placed equipment not found");

  // ❌ Interdiction de changer le point d'intérêt
  if (data.poiId !== undefined && data.poiId !== exists.poiId) {
    throw new Error(
      "Changing the point of interest of a placed equipment is not allowed"
    );
  }

  // Si on modifie le type
  if (data.typeId) {
    const type = await prisma.equipmentType.findUnique({
      where: { id: data.typeId },
    });
    if (!type) throw new Error("Equipment type not found");
  }

  return prisma.placedEquipment.update({
    where: { id },
    data,
  });
};

export const removeEquip = async (id: number) => {
  const exists = await prisma.placedEquipment.findUnique({ where: { id } });
  if (!exists) throw new Error("Placed equipment not found");

  return prisma.placedEquipment.delete({ where: { id } });
};
