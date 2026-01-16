import { z } from "zod";

const geoJsonSchema = z.object({
  type: z.enum(["Polygon", "LineString"]),
  coordinates: z.any(),
});

export const geometryCreateSchema = z
  .object({
    eventId: z.coerce.number().int().positive(),
    type: z.enum(["ZONE", "PARCOURS"]),
    name: z.string().min(2),
    color: z.string().min(3),
    coordinates: geoJsonSchema,

    startTime: z.coerce.date().optional(),
    speedMin: z.number().positive().optional(),
    speedMax: z.number().positive().optional(),
  })
  .superRefine((d, ctx) => {
    if (d.type !== "PARCOURS") {
      if (d.startTime !== undefined || d.speedMin !== undefined || d.speedMax !== undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "startTime/speedMin/speedMax are only allowed for PARCOURS",
          path: ["startTime"],
        });
      }
    }

    if (d.type === "ZONE" && d.coordinates.type !== "Polygon") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "ZONE must use GeoJSON Polygon",
        path: ["coordinates", "type"],
      });
    }
    if (d.type === "PARCOURS" && d.coordinates.type !== "LineString") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "PARCOURS must use GeoJSON LineString",
        path: ["coordinates", "type"],
      });
    }

    if (d.speedMin !== undefined && d.speedMax !== undefined && d.speedMin > d.speedMax) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "speedMin must be <= speedMax",
        path: ["speedMin"],
      });
    }
  });

export const geometryUpdateSchema = z
  .object({
    name: z.string().min(2).optional(),
    color: z.string().min(3).optional(),
    coordinates: geoJsonSchema.optional(),

    startTime: z.coerce.date().nullable().optional(),
    speedMin: z.number().positive().nullable().optional(),
    speedMax: z.number().positive().nullable().optional(),
  })
  .superRefine((d, ctx) => {
    if (
      d.speedMin !== undefined &&
      d.speedMax !== undefined &&
      d.speedMin !== null &&
      d.speedMax !== null &&
      d.speedMin > d.speedMax
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "speedMin must be <= speedMax",
        path: ["speedMin"],
      });
    }
  });

export type GeometryCreateInput = z.infer<typeof geometryCreateSchema>;
export type GeometryUpdateInput = z.infer<typeof geometryUpdateSchema>;
