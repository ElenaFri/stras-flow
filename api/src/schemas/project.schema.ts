import { z } from "zod";

// Schéma de la géométrie initiale obligatoire lors de la création
const firstGeometrySchema = z.object({
  type: z.enum(["polygon", "polyline", "point"]),
  data: z.any(), 
});


export const projectCreateSchema = z.object({
  name: z.string().min(2),
  date: z.coerce.date(),

  // un projet doit avoir AU MOINS une géométrie initiale
  firstGeometry: firstGeometrySchema,
});

export const projectUpdateSchema = projectCreateSchema.partial();

export const projectAssignTeamsSchema = z.object({
  teams: z
    .array(z.coerce.number().int().positive())
    .min(1, "At least one team is required"),
});

export type ProjectCreateInput = z.infer<typeof projectCreateSchema>;
export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;
export type ProjectAssignTeamsInput = z.infer<typeof projectAssignTeamsSchema>;
