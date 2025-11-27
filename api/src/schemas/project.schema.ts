import { z } from "zod";

// Schéma pour la première géométrie obligatoire à la création du projet
const firstGeometrySchema = z.object({
  type: z.enum(["polygon", "polyline", "point"]),
  data: z.any(), // même format que dans geometry.data
});

export const projectCreateSchema = z.object({
  name: z.string().min(2),
  date: z.string().datetime(),

  // 👇 nouvelle contrainte : un projet doit avoir au moins une géométrie
  firstGeometry: firstGeometrySchema,
});

export const projectUpdateSchema = projectCreateSchema.partial();

export const projectAssignTeamsSchema = z.object({
  teams: z
    .array(z.number().int().positive())
    .min(1, "At least one team is required"),
});

export type ProjectCreateInput = z.infer<typeof projectCreateSchema>;
export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;
export type ProjectAssignTeamsInput = z.infer<typeof projectAssignTeamsSchema>;
