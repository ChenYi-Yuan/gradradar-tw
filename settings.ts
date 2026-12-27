import { z } from "zod";
export const settings = z.strictObject({
  notes: z
    .record(z.string().regex(/^[a-z0-9-]+$/), z.string().max(1000))
    .optional(),
  version: z.literal(1),
  year: z.int().min(1).max(999),
  ids: z
    .array(
      z
        .string()
        .regex(/^[a-z0-9-]+$/)
        .max(128),
    )
    .max(20000),
});
