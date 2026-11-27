import { z } from "zod";

export const cartItemInputSchema = z.object({
  productId: z.string().trim().min(1, "Product ID is required."),
  quantity: z
    .number()
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be at least 1.")
    .max(1000, "Quantity cannot exceed 1000 per item."),
});

export const cartValidateSchema = z.object({
  items: z
    .array(cartItemInputSchema)
    .max(50, "Cart cannot contain more than 50 distinct items."),
});

export type CartItemInput = z.infer<typeof cartItemInputSchema>;
export type CartValidateInput = z.infer<typeof cartValidateSchema>;
