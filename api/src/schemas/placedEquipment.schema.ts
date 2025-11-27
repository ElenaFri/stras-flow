// src/schemas/placedEquipment.schema.ts
import { z } from "zod";

export const placedEquipmentCreateSchema = z.object({
  typeId: z.number().int().positive(),   
  poiId: z.number().int().positive(),   
  quantity: z.number().int().min(1),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

export const placedEquipmentUpdateSchema = z.object({
  typeId: z.number().int().positive().optional(),
  quantity: z.number().int().min(1).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lon: z.number().min(-180).max(180).optional(),

  poiId: z.never({
    message: "Changing the POI of a placed equipment is not allowed",
  }).optional(),
});

export type PlacedEquipmentCreateInput = z.infer<typeof placedEquipmentCreateSchema>;
export type PlacedEquipmentUpdateInput = z.infer<typeof placedEquipmentUpdateSchema>;
