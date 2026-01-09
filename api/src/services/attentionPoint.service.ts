import { PrismaClient } from "@prisma/client";
import {
  AttentionPointCreateInput,
  AttentionPointUpdateInput,
} from "../schemas/attentionPoint.schema";

const prisma = new PrismaClient();

export const getAllAttentionPoints = () => {
  return prisma.attentionPoint.findMany({
    include: {
      event: true,
    },
  });
};

export const getAttentionPointsByEvent = (eventId: number) => {
  return prisma.attentionPoint.findMany({
    where: { eventId },
    include: {
      event: true,
    },
  });
};

export const createAttentionPoint = async (data: AttentionPointCreateInput) => {
  const event = await prisma.event.findUnique({
    where: { id: data.eventId },
  });
  if (!event) throw new Error("Event does not exist");

  return prisma.attentionPoint.create({
    data: {
      name: data.name,
      address: data.address ?? null,
      lat: data.lat,
      lon: data.lon,
      comment: data.comment ?? null,
      photos: data.photos ?? [],
      eventId: data.eventId,
    },
  });
};

export const updateAttentionPoint = async (
  id: number,
  data: AttentionPointUpdateInput
) => {
  const existing = await prisma.attentionPoint.findUnique({ where: { id } });
  if (!existing) throw new Error("Attention point not found");

  return prisma.attentionPoint.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.address !== undefined && { address: data.address }),
      ...(data.lat !== undefined && { lat: data.lat }),
      ...(data.lon !== undefined && { lon: data.lon }),
      ...(data.comment !== undefined && { comment: data.comment }),
      ...(data.photos !== undefined && { photos: data.photos }),
    },
  });
};

export const deleteAttentionPoint = async (id: number) => {
  const existing = await prisma.attentionPoint.findUnique({ where: { id } });
  if (!existing) throw new Error("Attention point not found");

  return prisma.attentionPoint.delete({ where: { id } });
};
