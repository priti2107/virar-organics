import { z } from "zod";

export const productQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100, "Search query must be at most 100 characters.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  category: z
    .string()
    .trim()
    .max(100, "Category filter must be at most 100 characters.")
    .regex(
      /^[a-z0-9-]*$/,
      "Category filter must contain only lowercase letters, numbers, and hyphens."
    )
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export const productIdentifierSchema = z
  .string()
  .trim()
  .min(1, "Product identifier is required.")
  .max(120, "Product identifier is invalid.");

export type ProductQueryInput = z.infer<typeof productQuerySchema>;
