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

    photos?: string[];
    orderIndex?: number;
    expectedInstall?: string | Date;
    expectedRemove?: string | Date;
  };
};

type MobileSyncPayload = CreatePoiPayload;

export const syncFromMobile = async (data: MobileSyncPayload) => {
  
  
 
  console.log(JSON.stringify(data, null, 2));

  // Affiche juste un bout des photos pour éviter 3000 lignes
  if (data?.poi?.photos?.length) {
    console.log("📸  Nombre de photos envoyées :", data.poi.photos.length);
    console.log("📸  Première photo (début) :", data.poi.photos[0].slice(0, 50) + "…");
  }
  console.log("========================================");

  switch (data.operation) {
    case "create_poi": {
      const { geometryId, equipmentTypes, poi } = data;

      // vérifier que la géométrie existe
      const geometry = await prisma.geometry.findUnique({
        where: { id: geometryId },
      });
      if (!geometry) throw new Error("Geometry not found");

      // normalisation des photos
      const normalizedPhotos =
        poi.photos && Array.isArray(poi.photos)
          ? poi.photos.map((p) => String(p))
          : [];

      // créer le POI
      const createdPoi = await prisma.pointOfInterest.create({
        data: {
          name: poi.name,
          address: poi.address ?? null,
          lat: poi.lat,
          lon: poi.lon,
          comment: poi.comment ?? null,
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

    default:
      throw new Error("Unsupported operation (only create_poi is allowed)");
  }
};
