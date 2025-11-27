import { z } from "zod";

export const poiCreateSchema = z.object({
  name: z.string().min(1),
  address: z.string().optional(),

  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),

  comment: z.string().optional(),
  photos: z.array(z.string()).optional(),

  orderIndex: z.number().int().optional(),

  geometryId: z.number().int().positive(),

  expectedInstall: z.string().datetime().optional(),
  expectedRemove: z.string().datetime().optional(),
});

export const poiUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  address: z.string().optional(),

  lat: z.number().min(-90).max(90).optional(),
  lon: z.number().min(-180).max(180).optional(),

  comment: z.string().optional(),
  photos: z.array(z.string()).optional(),

  orderIndex: z.number().int().optional(),

  geometryId: z.number().int().positive().optional(),

  expectedInstall: z.string().datetime().optional(),
  expectedRemove: z.string().datetime().optional(),
});

export type POICreateInput = z.infer<typeof poiCreateSchema>;
export type POIUpdateInput = z.infer<typeof poiUpdateSchema>;
