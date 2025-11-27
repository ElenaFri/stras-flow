import { z } from "zod";

export const teamCreateSchema = z.object({
  number: z.coerce.number().int().min(1),
  name: z.string().min(2),
});

export const teamUpdateSchema = teamCreateSchema.partial();

export const teamMemberAssignSchema = z.object({
  userId: z.coerce.number().int().positive(),
});

export type TeamCreateInput = z.infer<typeof teamCreateSchema>;
export type TeamUpdateInput = z.infer<typeof teamUpdateSchema>;
