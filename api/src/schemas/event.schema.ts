import { z } from "zod";

const eventBaseSchema = z.object({
  title: z.string().min(2),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  description: z.string().optional(),
});

export const eventCreateSchema = eventBaseSchema.refine(
  (d) => d.endDate > d.startDate,
  { message: "endDate must be after startDate" }
);

export const eventUpdateSchema = eventBaseSchema.partial();
