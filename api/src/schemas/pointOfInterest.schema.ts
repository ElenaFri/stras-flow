import { z } from "zod";

export const poiCreateSchema = z.object({
  name: z.string().min(1),
  address: z.string().optional(),

  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),

  comment: z.string().optional(),
  photos: z.array(z.string()).optional(),

  orderIndex: z.coerce.number().int().optional(),

  geometryId: z.coerce.number().int().positive(),

  expectedInstall: z.coerce.date().optional(),
  expectedRemove: z.coerce.date().optional(),
});

export const poiUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  address: z.string().optional(),

  lat: z.coerce.number().min(-90).max(90).optional(),
  lon: z.coerce.number().min(-180).max(180).optional(),

  comment: z.string().optional(),
  photos: z.array(z.string()).optional(),

  orderIndex: z.coerce.number().int().optional(),

  geometryId: z.coerce.number().int().positive().optional(),

  expectedInstall: z.coerce.date().optional(),
  expectedRemove: z.coerce.date().optional(),
});

export type POICreateInput = z.infer<typeof poiCreateSchema>;
export type POIUpdateInput = z.infer<typeof poiUpdateSchema>;
