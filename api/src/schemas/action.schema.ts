import { z } from "zod";

export const actionCreateSchema = z.object({
  planningId: z.coerce.number().int().positive(),
  equipmentId: z.coerce.number().int().positive(),
  type: z.enum(["INSTALL", "REMOVE"]),
  at: z.coerce.date(),
});

export const actionUpdateSchema = z.object({
  type: z.enum(["INSTALL", "REMOVE"]).optional(),
  at: z.coerce.date().optional(),
});

export type ActionCreateInput = z.infer<typeof actionCreateSchema>;
export type ActionUpdateInput = z.infer<typeof actionUpdateSchema>;
