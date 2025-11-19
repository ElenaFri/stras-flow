import { PrismaClient } from "@prisma/client";
import { POICreateInput, POIUpdateInput } from "../schemas/pointOfInterest.schema";

const prisma = new PrismaClient();

export const getAllPoints = async () => {
  return prisma.pointOfInterest.findMany({
    include: {
      equipments: {
        include: {
          type: true,
        },
      },
    },
  });
};


export const createPointInteret = async (data: POICreateInput) => {
  const { equipments, ...rest } = data;

  if (equipments && equipments.length > 0) {

    const count = await prisma.placedEquipment.count({
      where: { id: { in: equipments } },
    });

    if (count !== equipments.length) {
      throw new Error("One or more equipment IDs do not exist.");
    }


    const alreadyAssigned = await prisma.placedEquipment.findMany({
      where: {
        id: { in: equipments },
        poiId: { not: null },
      },
    });

    if (alreadyAssigned.length > 0) {
      throw new Error(
        "Some equipment is already assigned to another point of interest: " +
        alreadyAssigned.map(e => e.id).join(", ")
      );
    }
  }

  return prisma.pointOfInterest.create({
    data: {
      ...rest,
      equipments: equipments
        ? { connect: equipments.map((id) => ({ id })) }
        : undefined,
    },
    include: { equipments: true },
  });
};


export const updatePointInteret = async (id: number, data: POIUpdateInput) => {
  const exists = await prisma.pointOfInterest.findUnique({ where: { id } });
  if (!exists) throw new Error("Point of interest not found.");

  const { equipments, ...rest } = data;

  if (equipments) {

    const count = await prisma.placedEquipment.count({
      where: { id: { in: equipments } },
    });

    if (count !== equipments.length) {
      throw new Error("One or more equipment IDs do not exist.");
    }


    const alreadyAssigned = await prisma.placedEquipment.findMany({
      where: {
        id: { in: equipments },
        AND: [
          { poiId: { not: null } },
          { poiId: { not: id } },
        ],
      },
    });

    if (alreadyAssigned.length > 0) {
      throw new Error(
        "Some equipment is already assigned to another point of interest: " +
        alreadyAssigned.map(e => e.id).join(", ")
      );
    }
  }

  return prisma.pointOfInterest.update({
    where: { id },
    data: {
      ...rest,
      equipments: equipments
        ? { set: equipments.map((eId) => ({ id: eId })) }
        : undefined,
    },
    include: { equipments: true },
  });
};


export const removePointInteret = async (id: number) => {
  const exists = await prisma.pointOfInterest.findUnique({ where: { id } });
  if (!exists) throw new Error("Point of interest not found.");

  return prisma.pointOfInterest.delete({
    where: { id },
  });
};
