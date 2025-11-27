import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();


export const getProjectDataForMobile = async (projectId: number) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      geometries: {
        include: {
          points: {
            include: {
              equipments: {
                include: { type: true }
              }
            }
          }
        }
      }
    }
  });

  if (!project) throw new Error("Project not found");

  return project;
};

export const syncPoiFromMobile = async (data: any) => {
  if (data.operation !== "create_poi") {
    throw new Error("Invalid operation");
  }

  const { poi, equipmentTypeId, geometryId } = data;

  // Vérifier géométrie
  const geometry = await prisma.geometry.findUnique({
    where: { id: geometryId },
    include: { project: true }
  });

  if (!geometry) throw new Error("Geometry not found");
  if (!geometry.project) throw new Error("Geometry must belong to a project");


  const createdPoi = await prisma.pointOfInterest.create({
    data: {
      name: poi.name,
      address: poi.address ?? null,
      lat: poi.lat,
      lon: poi.lon,
      comment: poi.comment ?? null,
      photos: poi.photos ?? [],
      orderIndex: poi.orderIndex ?? null,
      expectedInstall: poi.expectedInstall ? new Date(poi.expectedInstall) : null,
      expectedRemove: poi.expectedRemove ? new Date(poi.expectedRemove) : null,
      geometryId: geometryId, 
    }
  });

  const equipment = await prisma.placedEquipment.create({
    data: {
      typeId: equipmentTypeId,
      poiId: createdPoi.id,
      quantity: poi.quantity ?? 1,
      lat: createdPoi.lat,
      lon: createdPoi.lon,
    }
  });

  return {
    success: true,
    poiId: createdPoi.id,
    equipmentId: equipment.id,
    message: "POI synchronized successfully"
  };
};
