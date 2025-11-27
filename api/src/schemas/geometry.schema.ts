import { z } from "zod";

export const geometryCreateSchema = z.object({
  projectId: z.coerce.number().int().positive(),
  type: z.enum(["polygon", "polyline", "point"]),
  data: z.any(), // GeoJSON / points / etc.
});

export const geometryUpdateSchema = geometryCreateSchema.partial();

export type GeometryCreateInput = z.infer<typeof geometryCreateSchema>;
export type GeometryUpdateInput = z.infer<typeof geometryUpdateSchema>;
