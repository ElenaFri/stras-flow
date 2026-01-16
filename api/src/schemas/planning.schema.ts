import { z } from "zod";

export const planningCreateSchema = z.object({
  teamId: z.coerce.number().int().positive(),
  route: z.any().optional(), // Json
});

export const planningUpdateSchema = z.object({
  route: z.any().optional(),
});

export type PlanningCreateInput = z.infer<typeof planningCreateSchema>;
export type PlanningUpdateInput = z.infer<typeof planningUpdateSchema>;
