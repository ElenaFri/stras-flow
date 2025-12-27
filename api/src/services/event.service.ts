import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export const listEvents = () =>
  prisma.event.findMany({
    include: {
      geometries: {
        include: {
          points: {
            include: { equipments: true },
          },
        },
      },
      points: {
        include: { equipments: true },
      },
      teams: true,
    },
  });

  export const createEvent = async (data: any) => {
  const { securityZones, ...eventData } = data;
  
  return prisma.event.create({
    data: {
      ...eventData,
      geometries: securityZones && securityZones.length > 0
        ? {
            create: securityZones.map((zone: any) => ({
              type: zone.type || 'ZONE',
              name: zone.name,
              color: zone.color || '#8A33A6',
              coordinates: zone.geometry,
              startTime: zone.startTime ? new Date(zone.startTime) : null,
              speedMin: zone.speedMin || null,
              speedMax: zone.speedMax || null,
            })),
          }
        : undefined,
    },
  });
};


export const getEventById = (id: number) =>
  prisma.event.findUnique({
    where: { id },
    include: {
      geometries: {
        include: {
          points: {
            include: { equipments: true },
          },
        },
      },
      points: {
        include: { equipments: true },
      },
      teams: {
        include: { users: true },
      },
    },
  });

  export const updateEvent = async (id: number, data: any) => {
    const existing = await prisma.event.findUnique({
      where: { id },
    });
  
    if (!existing) {
      throw new Error("Event not found");
    }
  
    // Valider les dates seulement si au moins une est fournie
    if (data.startDate || data.endDate) {
      const newStart = data.startDate ?? existing.startDate;
      const newEnd   = data.endDate   ?? existing.endDate;
    
      if (newEnd <= newStart) {
        throw new Error("endDate must be after startDate");
      }
    }
  
    return prisma.event.update({
      where: { id },
      data,
    });
  };
  

export const deleteEvent = async (id: number) => {
  // suppression volontairement en service
  return prisma.event.delete({
    where: { id },
  });
};
