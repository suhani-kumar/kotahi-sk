import { z } from "zod";
import { doiSuffixSchema } from "./submission";

// A hand-edited or stale URL should still show a table, so bad values fall back.
export const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().catch(1),
  q: z
    .string()
    .trim()
    .transform((q) => q || undefined)
    .optional()
    .catch(undefined),
  status: z.string().optional().catch(undefined),
  updated: z.enum(["week", "month", "3months"]).optional().catch(undefined),
});

export const doiAvailabilityQuerySchema = z.object({
  suffix: doiSuffixSchema.min(1, "Enter a DOI suffix"),
  excludeId: z.coerce.number().int().positive().optional(),
});

export const coAuthorSearchSchema = z.object({
  search: z
    .string({ error: "Enter at least 2 characters" })
    .trim()
    .min(2, "Enter at least 2 characters"),
});
