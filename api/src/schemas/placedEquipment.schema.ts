// src/schemas/placedEquipment.schema.ts
import { z } from "zod";

export const placedEquipmentCreateSchema = z.object({
    typeId: z.number().int().positive().optional(),
    typeName: z.string().min(1).optional(),
    poiId: z.number().int().positive(), //  obligatoire maintenant
    quantity: z.number().int().min(1),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
  })
  .refine(
    (data) => data.typeId || data.typeName,
    {
      message: "Either typeId or typeName must be provided",
      path: ["typeId"], // indique l'erreur à côté de typeId
    }
  );

export const placedEquipmentUpdateSchema = z.object({
  typeId: z.number().int().positive().optional(),
  typeName: z.string().min(1).optional(),

  poiId: z.number().int().positive().optional(), 
  quantity: z.number().int().min(1).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lon: z.number().min(-180).max(180).optional(),
});
export type PlacedEquipmentCreateInput = z.infer<typeof placedEquipmentCreateSchema>;
export type PlacedEquipmentUpdateInput = z.infer<typeof placedEquipmentUpdateSchema>;
