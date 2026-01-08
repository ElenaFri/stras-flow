import { z } from "zod";

const equipmentAssignmentSchema = z.object({
  equipmentId: z.coerce.number().int().positive(),
  installAt: z.coerce.date().optional(),
  removeAt: z.coerce.date().optional(),
});

export const teamAssignmentCreateSchema = z.object({
  equipments: z.array(equipmentAssignmentSchema).min(1),
  route: z.any().optional(), // GeoJSON route
});

export type TeamAssignmentInput = z.infer<typeof teamAssignmentCreateSchema>;
