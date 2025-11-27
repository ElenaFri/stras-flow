import { z } from "zod";

export const geometryCreateSchema = z.object({
  projectId: z.number().int().positive(),
  type: z.enum(["polygon", "polyline", "point"]),
  data: z.any() // tableau de points, GeoJSON, etc.
});

export const geometryUpdateSchema = geometryCreateSchema.partial();

export type GeometryCreateInput = z.infer<typeof geometryCreateSchema>;
export type GeometryUpdateInput = z.infer<typeof geometryUpdateSchema>;
