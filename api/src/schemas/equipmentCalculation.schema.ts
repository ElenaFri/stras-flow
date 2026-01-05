import { z } from "zod";

const geoJsonLineStringSchema = z.object({
  type: z.literal("LineString"),
  coordinates: z.array(z.tuple([z.number(), z.number()])).min(2),
});

export const equipmentCalculationSchema = z.object({
  geometry: geoJsonLineStringSchema,
  equipmentTypeId: z.coerce.number().int().positive(),
  equipmentSize: z.string().min(1), // ex: "2m", "9.35m", "0.6x0.6x1m"
  width: z.number().positive().optional(), // largeur optionnelle en mètres
});

export type EquipmentCalculationInput = z.infer<typeof equipmentCalculationSchema>;
