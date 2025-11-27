import { PrismaClient } from "@prisma/client";
import {
  EquipmentTypeCreateInput,
  EquipmentTypeUpdateInput,
} from "../schemas/equipmentType.schema";

const prisma = new PrismaClient();

export const getTypes = () =>
  prisma.equipmentType.findMany();

export const getTypeById = (id: number) =>
  prisma.equipmentType.findUnique({
    where: { id },
  });

export const getTypeByName = (name: string) =>
  prisma.equipmentType.findUnique({
    where: { name },
  });

export const createType = (data: EquipmentTypeCreateInput) => {
  return prisma.equipmentType.create({
    data: {
      name: data.name,
      description: data.description ?? null,
      sizes: data.sizes ?? [],
    },
  });
};

export const updateType = (id: number, data: EquipmentTypeUpdateInput) => {
  return prisma.equipmentType.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.sizes !== undefined && { sizes: data.sizes }),
    },
  });
};
export const deleteType = async (id: number) => {
  const usageCount = await prisma.placedEquipment.count({
    where: { typeId: id }
  });

  if (usageCount > 0) {
    throw new Error("Equipment type is in use and cannot be deleted");
  }

  return prisma.equipmentType.delete({ where: { id } });
};

