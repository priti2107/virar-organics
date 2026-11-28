import { z } from "zod";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const adminProductQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  categoryId: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  status: z
    .enum(["all", "active", "inactive"])
    .optional()
    .default("all"),
});

export const adminCreateProductSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters.")
    .max(120, "Product name must be at most 120 characters."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters.")
    .max(140, "Slug must be at most 140 characters.")
    .regex(
      slugRegex,
      "Slug must contain only lowercase letters, numbers, and hyphens."
    ),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters.")
    .max(2000, "Description must be at most 2000 characters."),
  priceInPaise: z
    .number()
    .int("Price in paise must be a whole integer.")
    .min(0, "Price cannot be negative.")
    .max(100_000_000, "Price is too large."),
  unit: z
    .string()
    .trim()
    .min(1, "Unit is required (e.g. 1 kg, 500 ml).")
    .max(40, "Unit must be at most 40 characters."),
  stock: z
    .number()
    .int("Stock must be a whole integer.")
    .min(0, "Stock cannot be negative.")
    .max(1_000_000, "Stock is too large."),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null))
    .refine(
      (val) =>
        val === null ||
        val.startsWith("/") ||
        val.startsWith("https://") ||
        val.startsWith("http://"),
      "Image URL must be a valid http(s) URL or relative path starting with /."
    ),
  isActive: z.boolean().optional().default(true),
  categoryId: z.string().trim().min(1, "Category is required."),
});

export const adminUpdateProductSchema = adminCreateProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one product field must be provided.",
  });

export type AdminCreateProductInput = z.infer<typeof adminCreateProductSchema>;
export type AdminUpdateProductInput = z.infer<typeof adminUpdateProductSchema>;
