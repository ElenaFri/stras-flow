import { z } from "zod";

const attentionPointBaseSchema = z.object({
  eventId: z.coerce.number().int().positive(),
  name: z.string().min(1),
  address: z.string().optional(),

  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),

  comment: z.string().optional(),
  photos: z.array(z.string()).optional(),
});

export const attentionPointCreateSchema = attentionPointBaseSchema;

export const attentionPointUpdateSchema = attentionPointBaseSchema
  .omit({ eventId: true })
  .partial();

export type AttentionPointCreateInput = z.infer<typeof attentionPointCreateSchema>;
export type AttentionPointUpdateInput = z.infer<typeof attentionPointUpdateSchema>;
