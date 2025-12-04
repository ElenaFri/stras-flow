import { z } from "zod";

//  la geo initiale obligatoire lors de la création
const firstGeometrySchema = z.object({
  type: z.enum(["polygon", "polyline", "point"]),
  data: z.any(),
});

export const projectCreateSchema = z.object({
  name: z.string().min(2),
  date: z.coerce.date(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),

  description: z.string().optional(), 

  // un projet doit avoir au moins une géométrie initiale
  firstGeometry: firstGeometrySchema,
});

// UPDATE autorise tout en option, donc description aussi
export const projectUpdateSchema = projectCreateSchema.partial();

export const projectAssignTeamsSchema = z.object({
  teams: z
    .array(z.coerce.number().int().positive())
    .min(1, "At least one team is required"),
});

export type ProjectCreateInput = z.infer<typeof projectCreateSchema>;
export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;
export type ProjectAssignTeamsInput = z.infer<typeof projectAssignTeamsSchema>;