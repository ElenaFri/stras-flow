import { z } from "zod";

const eventBaseSchema = z.object({
  title: z.string().min(2),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  description: z.string().optional(),
});

const geometrySchema = z.union([
  z.object({
    type: z.literal("Polygon"),
    coordinates: z.array(z.array(z.tuple([z.number(), z.number()]))),
  }),
  z.object({
    type: z.literal("LineString"),
    coordinates: z.array(z.tuple([z.number(), z.number()])),
  }),
]);

const securityZoneSchema = z.object({
  name: z.string().min(1),
  type: z.enum(["ZONE", "PARCOURS"]).optional(),
  geometry: geometrySchema,
  color: z.string().optional(),
  startTime: z.string().optional(),
  speedMin: z.number().optional(),
  speedMax: z.number().optional(),
});

export const eventCreateSchema = eventBaseSchema.extend({
  securityZones: z.array(securityZoneSchema).optional(),
}).refine(
  (d) => d.endDate > d.startDate,
  { message: "endDate must be after startDate" }
);

export const eventUpdateSchema = eventBaseSchema.partial().extend({
  securityZones: z.array(securityZoneSchema).optional(),
});

