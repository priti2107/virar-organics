import { z } from "zod";

export const bulkEnquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be at most 100 characters."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .regex(
      /^\+?[0-9]{10,15}$/,
      "Phone number must be 10 to 15 digits (optional leading +)."
    ),
  productId: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  productName: z
    .string()
    .trim()
    .min(2, "Please specify a product or products of interest.")
    .max(200, "Product name must be at most 200 characters."),
  requestedQuantity: z.coerce
    .number()
    .int("Required quantity must be a whole number.")
    .min(1, "Required quantity must be at least 1.")
    .max(1_000_000, "Required quantity is too large."),
  message: z
    .string()
    .trim()
    .max(2000, "Message must be at most 2000 characters.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type BulkEnquiryInput = z.infer<typeof bulkEnquirySchema>;
