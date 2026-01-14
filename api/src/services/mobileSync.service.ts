import { PrismaClient } from "@prisma/client";
import { writeFileSync } from "fs";
import { join } from "path";

const prisma = new PrismaClient();

// Timestamp de dernière synchronisation
let lastSyncTimestamp = Date.now();

export function getLastSyncTimestamp() {
  return lastSyncTimestamp;
}

export function updateSyncTimestamp() {
  lastSyncTimestamp = Date.now();
}

/**
 * PC → mobile
 * Le mobile reçoit :
 * - l’event
 * - UNIQUEMENT les géométries (dessins)
 * - AUCUN POI
 */
export const getEventDataForMobile = async (eventId: number) => {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      title: true,
      startDate: true,
      endDate: true,
      geometries: {
        select: {
          id: true,
          type: true,
          name: true,
          color: true,
          coordinates: true,
          startTime: true,
          speedMin: true,
          speedMax: true,
        },
      },
      teams: {
        select: {
          plannings: {
            select: {
              id: true,
              teamId: true,
              route: true,
              actions: {
                select: {
                  id: true,
                  planningId: true,
                  equipmentId: true,
                  type: true,
                  at: true,
                  equipment: {
                    select: {
                      id: true,
                      typeId: true,
                      eventId: true,
                      poiId: true,
                      elements: true,
                      elementLength: true,
                      lat: true,
                      lon: true,
                      geometry: true,
                      installAt: true,
                      removeAt: true,
                      comment: true,
                      type: {
                        select: {
                          id: true,
                          name: true,
                          description: true,
                          sizes: true,
                        }
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!event) {
    throw new Error("Event not found");
  }
  
  return event;
};

/**
 * Payload mobile → PC
 * POI toujours dans un EVENT
 * Geometry OPTIONNELLE
 */
type CreatePoiPayload = {
  operation: "create_poi";
  eventId: number;
  geometryId?: number | null;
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
  console.log("📱 MOBILE SYNC PAYLOAD");
  console.log(JSON.stringify(data, null, 2));
  console.log("========================================");

  switch (data.operation) {
    case "create_poi": {
      const { eventId, geometryId, equipmentTypes, poi } = data;

      const event = await prisma.event.findUnique({
        where: { id: eventId },
      });
      if (!event) throw new Error("Event not found");

      let geometry = null;
      if (geometryId !== undefined && geometryId !== null) {
        geometry = await prisma.geometry.findUnique({
          where: { id: geometryId },
        });
        if (!geometry) throw new Error("Geometry not found");
        if (geometry.eventId !== eventId) {
          throw new Error("Geometry does not belong to this event");
        }
      }

      const normalizedPhotos =
        poi.photos && Array.isArray(poi.photos)
          ? poi.photos.map(String)
          : [];

      // Sauvegarder les photos base64 en fichiers et obtenir les chemins
      const photoFilenames: string[] = [];
      const timestamp = Date.now();
      
      for (let i = 0; i < normalizedPhotos.length; i++) {
        const photoData = normalizedPhotos[i];
        
        // Vérifier si c'est une data URI base64
        if (photoData.startsWith("data:image/")) {
          try {
            // Extraire le type et les données base64
            const matches = photoData.match(/^data:image\/(\w+);base64,(.+)$/);
            if (matches) {
              const extension = matches[1]; // jpeg, png, etc.
              const base64Data = matches[2];
              
              // Créer un nom de fichier unique avec timestamp
              const filename = `poi_${timestamp}_${i}.${extension}`;
              const filepath = join(process.cwd(), "public", "photos", filename);
              
              // Convertir base64 en buffer et sauvegarder
              const buffer = Buffer.from(base64Data, "base64");
              writeFileSync(filepath, buffer);
              
              // Stocker seulement le nom du fichier (pas le chemin complet)
              photoFilenames.push(filename);
            }
          } catch (error) {
            console.error("Erreur lors de la sauvegarde de la photo:", error);
          }
        } else {
          // Si ce n'est pas base64, garder tel quel (ancien format)
          photoFilenames.push(photoData);
        }
      }

      const createdPoi = await prisma.pointOfInterest.create({
        data: {
          name: poi.name,
          address: poi.address ?? null,
          lat: poi.lat,
          lon: poi.lon,
          comment: poi.comment ?? null,
          photos: photoFilenames,
          orderIndex: poi.orderIndex ?? null,
          expectedInstall: poi.expectedInstall
            ? new Date(poi.expectedInstall)
            : null,
          expectedRemove: poi.expectedRemove
            ? new Date(poi.expectedRemove)
            : null,
          eventId,
          geometryId: geometry ? geometry.id : null,
        },
      });

      const createdEquipments = [];

      for (const typeId of equipmentTypes) {
        const type = await prisma.equipmentType.findUnique({
          where: { id: typeId },
        });
        if (!type) continue;

        const eq = await prisma.placedEquipment.create({
          data: {
            typeId,
            eventId,
            poiId: createdPoi.id,
            elements: 1,
            lat: poi.lat,
            lon: poi.lon,
          },
        });

        createdEquipments.push(eq);
      }

      // Mettre à jour le timestamp
      updateSyncTimestamp();

      return {
        success: true,
        operation: "create_poi",
        poi: createdPoi,
        equipments: createdEquipments,
      };
    }

    default:
      throw new Error("Unsupported operation");
  }
};
