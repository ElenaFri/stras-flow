import { z } from "zod";

export const placedEquipmentCreateSchema = z.object({
  typeId: z.coerce.number().int().positive(),
  poiId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1),
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
});

export const placedEquipmentUpdateSchema = z.object({
  typeId: z.coerce.number().int().positive().optional(),
  quantity: z.coerce.number().int().min(1).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lon: z.coerce.number().min(-180).max(180).optional(),

  // Mise à jour du POI interdite
  poiId: z.never({
    message: "Changing the POI of a placed equipment is not allowed",
  }).optional(),
});

export type PlacedEquipmentCreateInput = z.infer<typeof placedEquipmentCreateSchema>;
export type PlacedEquipmentUpdateInput = z.infer<typeof placedEquipmentUpdateSchema>;
