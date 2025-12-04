import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();


export const getProjectDataForMobile = async (projectId: number) => {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      teams: true,
      geometries: {
        include: {
          points: {
            include: {
              equipments: { include: { type: true } },
            },
          },
        },
      },
    },
  });

  if (!project) throw new Error("Project not found");
  return project;
};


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

    // photos base64 envoyées par le mobile
    photos?: string[];
    orderIndex?: number;
    expectedInstall?: string | Date;
    expectedRemove?: string | Date;
  };
};

type MobileSyncPayload = CreatePoiPayload;


export const syncFromMobile = async (data: MobileSyncPayload) => {
  switch (data.operation) {
    case "create_poi": {
      const { geometryId, equipmentTypes, poi } = data;

      // vrifier que la géométrie existe
      const geometry = await prisma.geometry.findUnique({
        where: { id: geometryId },
      });
      if (!geometry) throw new Error("Geometry not found");

      // normalisation des photos
      const normalizedPhotos =
        poi.photos && Array.isArray(poi.photos)
          ? poi.photos.map((p) => String(p)) // sécurise en string
          : [];

      // créer le POI
      const createdPoi = await prisma.pointOfInterest.create({
        data: {
          name: poi.name,
          address: poi.address ?? null,
          lat: poi.lat,
          lon: poi.lon,
          comment: poi.comment ?? null,

          // stocke le tableau des photos Base64
          photos: normalizedPhotos,
          orderIndex: poi.orderIndex ?? null,
          expectedInstall: poi.expectedInstall
            ? new Date(poi.expectedInstall)
            : null,
          expectedRemove: poi.expectedRemove
            ? new Date(poi.expectedRemove)
            : null,
          geometryId,
        },
      });

      // ajouter les équipements liés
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
            quantity: 1,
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

    default: {
      throw new Error("Unsupported operation (only create_poi is allowed)");
    }
  }
};
