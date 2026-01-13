import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export const listEvents = () =>
  prisma.event.findMany({
    include: {
      geometries: {
        include: {
          points: {
            include: { geometry: true }, 
          },
        },
      },
      points: true,       
      equipments: true,   
      teams: true,
    },
  });

export const createEvent = async (data: any) => {
  const { securityZones, ...eventData } = data;

  return prisma.event.create({
    data: {
      ...eventData,
      geometries:
        securityZones && securityZones.length > 0
          ? {
              create: securityZones.map((zone: any) => ({
                type: zone.type || "ZONE",
                name: zone.name,
                color: zone.color || "#8A33A6",
                coordinates: zone.geometry,
                startTime: zone.startTime ? new Date(zone.startTime) : null,
                speedMin: zone.speedMin || null,
                speedMax: zone.speedMax || null,
              })),
            }
          : undefined,
    },
    include: {
      geometries: true,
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
            include: { geometry: true }, 
          },
        },
      },
      points: true,      
      equipments: {
        include: {
          type: true,    
        },
      },
      teams: {
        include: { users: true },
      },
    },
  });

export const updateEvent = async (id: number, data: any) => {
  const { securityZones, ...eventData } = data;
  
  const existing = await prisma.event.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new Error("Event not found");
  }

  // Valider les dates seulement si au moins une est fournie
  if (eventData.startDate || eventData.endDate) {
    const newStart = eventData.startDate ?? existing.startDate;
    const newEnd = eventData.endDate ?? existing.endDate;

    if (newEnd <= newStart) {
      throw new Error("endDate must be after startDate");
    }
  }

  // Si securityZones est fourni, ajouter les nouvelles géométries
  const updateData: any = { ...eventData };
  
  if (securityZones !== undefined && Array.isArray(securityZones) && securityZones.length > 0) {
    // Ajouter les nouvelles géométries sans supprimer les anciennes
    updateData.geometries = {
      create: securityZones.map((zone: any) => ({
        type: zone.type || "ZONE",
        name: zone.name,
        color: zone.color || "#8A33A6",
        coordinates: zone.geometry,
        startTime: zone.startTime ? new Date(zone.startTime) : null,
        speedMin: zone.speedMin || null,
        speedMax: zone.speedMax || null,
      })),
    };
  }

  return prisma.event.update({
    where: { id },
    data: updateData,
    include: {
      geometries: true,
    },
  });
};

export const deleteEvent = async (id: number) => {
  return prisma.event.delete({
    where: { id },
  });
};
