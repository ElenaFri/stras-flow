import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Sens 1 : PC → Mobile
 * Retourne un projet complet pour le mobile.
 */
export const getProjectDataForMobile = async (projectId: number) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      teams: true,
      geometries: {
        include: {
          points: {
            include: {
              equipments: { include: { type: true } }
            }
          }
        }
      }
    }
  });

  if (!project) throw new Error("Project not found");
  return project;
};

// types de payload venant du mobile
type CreatePoiPayload = {
  operation: "create_poi";
  geometryId: number;
  equipmentTypes: number[];    
  poi: {
    name: string;
    lat: number;
    lon: number;
    address?: string;
    comment?: string;
    photos?: string[];
    orderIndex?: number;
    expectedInstall?: string | Date;
    expectedRemove?: string | Date;
  };
};


type UpdatePoiPayload = {
  operation: "update_poi";
  poiId: number;
  equipmentTypes?: number[];     
  poi?: {
    name?: string;
    lat?: number;
    lon?: number;
    address?: string;
    comment?: string;
    photos?: string[];
    orderIndex?: number;
    expectedInstall?: string | Date | null;
    expectedRemove?: string | Date | null;
  };
};

type DeletePoiPayload = {
  operation: "delete_poi";
  poiId: number;
};

type MobileSyncPayload = CreatePoiPayload | UpdatePoiPayload | DeletePoiPayload;

/**
 * Sens 2 : Mobile → PC
 *  create / update / delete d’un poi 
 */
export const syncFromMobile = async (data: MobileSyncPayload) => {
  switch (data.operation) {
    case "create_poi": {
      const { geometryId, equipmentTypes, poi } = data;
    
      const geometry = await prisma.geometry.findUnique({
        where: { id: geometryId },
      });
      if (!geometry) throw new Error("Geometry not found");
    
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
          geometryId,
        },
      });
    
      // Un équipement par type
      const createdEquipments = [];
    
      for (const typeId of equipmentTypes) {
        const equipmentType = await prisma.equipmentType.findUnique({
          where: { id: typeId },
        });
        if (!equipmentType) continue;
    
        const eq = await prisma.placedEquipment.create({
          data: {
            typeId,
            poiId: createdPoi.id,
            quantity: 1,       // par defaut 1
            lat: poi.lat,
            lon: poi.lon,
          },
        });
    
        createdEquipments.push(eq);
      }
    
      return {
        success: true,
        operation: "create_poi",
        poi: createdPoi,
        equipments: createdEquipments,
      };
    }
    
    case "update_poi": {
      const { poiId, equipmentTypes, poi } = data;
    
      const existing = await prisma.pointOfInterest.findUnique({
        where: { id: poiId },
      });
      if (!existing) throw new Error("Point of interest not found");
    
      const updatedPoi = await prisma.pointOfInterest.update({
        where: { id: poiId },
        data: {
          ...(poi?.name !== undefined && { name: poi.name }),
          ...(poi?.address !== undefined && { address: poi.address }),
          ...(poi?.lat !== undefined && { lat: poi.lat }),
          ...(poi?.lon !== undefined && { lon: poi.lon }),
          ...(poi?.comment !== undefined && { comment: poi.comment }),
          ...(poi?.photos !== undefined && { photos: poi.photos }),
          ...(poi?.orderIndex !== undefined && { orderIndex: poi.orderIndex }),
          ...(poi?.expectedInstall !== undefined && {
            expectedInstall: poi.expectedInstall ? new Date(poi.expectedInstall) : null,
          }),
          ...(poi?.expectedRemove !== undefined && {
            expectedRemove: poi.expectedRemove ? new Date(poi.expectedRemove) : null,
          }),
        },
      });
    
      let newEquipments = [];
    
      // 2) Mise à jour des équipements SI equipmentTypes est fourni
      if (equipmentTypes !== undefined) {
        await prisma.placedEquipment.deleteMany({
          where: { poiId },
        });
    
        for (const typeId of equipmentTypes) {
          const equipmentType = await prisma.equipmentType.findUnique({
            where: { id: typeId },
          });
          if (!equipmentType) continue;
    
          const eq = await prisma.placedEquipment.create({
            data: {
              typeId,
              poiId,
              quantity: 1,
              lat: updatedPoi.lat,
              lon: updatedPoi.lon,
            },
          });
    
          newEquipments.push(eq);
        }
      }
    
      return {
        success: true,
        operation: "update_poi",
        poi: updatedPoi,
        equipments: newEquipments,
      };
    }
    

    case "delete_poi": {
      const { poiId } = data;

      const deleted = await prisma.pointOfInterest.delete({
        where: { id: poiId },
      });

      return {
        success: true,
        operation: "delete_poi",
        poiId: deleted.id,
      };
    }

    default: {
      const _exhaustiveCheck: never = data;
      throw new Error("Unsupported operation");
    }
  }
};
