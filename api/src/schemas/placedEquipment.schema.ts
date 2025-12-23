import { z } from "zod";

const placedEquipmentBaseSchema = z.object({
  typeId: z.coerce.number().int().positive(),
  poiId: z.coerce.number().int().positive(),

  elements: z.coerce.number().int().min(1),
  elementLength: z.number().positive().optional(),

  lat: z.number().min(-90).max(90).optional(),
lon: z.number().min(-180).max(180).optional(),


  installAt: z.coerce.date().optional(),
  removeAt: z.coerce.date().optional(),
});

export const placedEquipmentCreateSchema = placedEquipmentBaseSchema.refine(
  (d) => !d.installAt || !d.removeAt || d.removeAt > d.installAt,
  { message: "removeAt must be after installAt", path: ["removeAt"] }
);

export const placedEquipmentUpdateSchema = placedEquipmentBaseSchema
  .omit({ poiId: true })
  .partial();

export type PlacedEquipmentCreateInput = z.infer<typeof placedEquipmentCreateSchema>;
export type PlacedEquipmentUpdateInput = z.infer<typeof placedEquipmentUpdateSchema>;
