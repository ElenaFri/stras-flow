import { z } from "zod";

export const equipmentTypeCreateSchema = z.object({
  name: z.string().min(2, "Name must contain at least 2 characters"),
  description: z.string().optional(),
  sizes: z.array(z.string()).optional().default([]),
});

export const equipmentTypeUpdateSchema = equipmentTypeCreateSchema.partial();

export type EquipmentTypeCreateInput = z.infer<typeof equipmentTypeCreateSchema>;
export type EquipmentTypeUpdateInput = z.infer<typeof equipmentTypeUpdateSchema>;
