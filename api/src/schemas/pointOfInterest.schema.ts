import { z } from "zod";

export const poiCreateSchema = z.object({
  name: z.string().min(1),
  address: z.string().optional(),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  comment: z.string().optional(),
  photos: z.array(z.string()).optional(),
  orderIndex: z.number().int().optional(),
  equipments: z.array(z.number()).optional()  
});

export const poiUpdateSchema = poiCreateSchema.partial();

export type POICreateInput = z.infer<typeof poiCreateSchema>;
export type POIUpdateInput = z.infer<typeof poiUpdateSchema>;
