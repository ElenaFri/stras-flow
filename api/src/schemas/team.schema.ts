import { z } from "zod";

export const teamCreateSchema = z.object({
  eventId: z.coerce.number().int().positive(),
  name: z.string().min(2),
});

export const teamUpdateSchema = z.object({
  name: z.string().min(2).optional(),
});

export const teamMemberAssignSchema = z.object({
  userId: z.coerce.number().int().positive(),
});


export type TeamCreateInput = z.infer<typeof teamCreateSchema>;
export type TeamUpdateInput = z.infer<typeof teamUpdateSchema>;
