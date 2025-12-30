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

  // Si une géométrie polyligne est fournie, utiliser le premier point comme lat/lon
  let finalLat: number;
  let finalLon: number;
  let finalGeometry: any = null;

  if ((data as any).geometry) {
    finalGeometry = (data as any).geometry;
    // Utiliser le premier point de la polyligne comme coordonnées de référence
    const firstPoint = (data as any).geometry.coordinates[0];
    finalLon = firstPoint[0];
    finalLat = firstPoint[1];
  } else {
    // Sinon, utiliser lat/lon fournis ou ceux du POI
    finalLat =
      (data as any).lat !== undefined && (data as any).lat !== null
        ? (data as any).lat
        : poi.lat;

    finalLon =
      (data as any).lon !== undefined && (data as any).lon !== null
        ? (data as any).lon
        : poi.lon;
  }

  return prisma.placedEquipment.create({
    data: {
      typeId: data.typeId,
      poiId: data.poiId,
      eventId: poi.eventId, 

      elements: data.elements,
      elementLength: data.elementLength ?? null,

      lat: finalLat,
      lon: finalLon,
      geometry: finalGeometry,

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

  // Gérer la mise à jour de la géométrie
  const updateData: any = {
    ...(data.typeId !== undefined && { typeId: data.typeId }),
    ...(data.elements !== undefined && { elements: data.elements }),
    ...(data.elementLength !== undefined && { elementLength: data.elementLength }),
    ...(data.installAt !== undefined && { installAt: data.installAt }),
    ...(data.removeAt !== undefined && { removeAt: data.removeAt }),
  };

  // Si une nouvelle géométrie est fournie, mettre à jour lat/lon avec le premier point
  if ((data as any).geometry) {
    updateData.geometry = (data as any).geometry;
    const firstPoint = (data as any).geometry.coordinates[0];
    updateData.lon = firstPoint[0];
    updateData.lat = firstPoint[1];
  } else {
    // Sinon, mettre à jour lat/lon normalement si fournis
    if (data.lat !== undefined) updateData.lat = data.lat;
    if (data.lon !== undefined) updateData.lon = data.lon;
  }

  return prisma.placedEquipment.update({
    where: { id },
    data: updateData,
    include: { type: true, poi: true },
  });
};

export const removeEquip = async (id: number) => {
  const exists = await prisma.placedEquipment.findUnique({ where: { id } });
  if (!exists) throw new Error("Placed equipment not found");

  return prisma.placedEquipment.delete({ where: { id } });
};
