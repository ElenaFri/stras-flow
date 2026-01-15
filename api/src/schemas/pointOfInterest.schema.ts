import { z } from "zod";

const poiBaseSchema = z.object({
  eventId: z.coerce.number().int().positive(),
  name: z.string().min(1),
  address: z.string().optional(),

  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),

  comment: z.string().optional(),
  photos: z.array(z.string()).optional(),

  orderIndex: z.coerce.number().int().optional(),
  geometryId: z.number().int().positive().nullable().optional(),

  expectedInstall: z.coerce.date().optional(),
  expectedRemove: z.coerce.date().optional(),

  treated: z.coerce.boolean().optional(), 
});


export const poiCreateSchema = poiBaseSchema.refine(
  (d) => !d.expectedInstall || !d.expectedRemove || d.expectedRemove > d.expectedInstall,
  { message: "expectedRemove must be after expectedInstall", path: ["expectedRemove"] }
);

export const poiUpdateSchema = poiBaseSchema
  .omit({ eventId: true })
  .partial()
  .extend({
    treated: z.coerce.boolean().optional(),
  });
  

export type POICreateInput = z.infer<typeof poiCreateSchema>;
export type POIUpdateInput = z.infer<typeof poiUpdateSchema>;
