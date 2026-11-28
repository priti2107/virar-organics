import { z } from "zod";
import { cartItemInputSchema } from "@/validators/cart";

export const shippingAddressSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name must be at most 100 characters."),
  phone: z
    .string()
    .trim()
    .regex(
      /^\+?[0-9]{10,15}$/,
      "Phone number must be 10 to 15 digits (optional leading +)."
    ),
  line1: z
    .string()
    .trim()
    .min(5, "Address line must be at least 5 characters.")
    .max(200, "Address line must be at most 200 characters."),
  line2: z
    .string()
    .trim()
    .max(200, "Address line 2 must be at most 200 characters.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  city: z
    .string()
    .trim()
    .min(2, "City must be at least 2 characters.")
    .max(100, "City must be at most 100 characters."),
  state: z
    .string()
    .trim()
    .min(2, "State must be at least 2 characters.")
    .max(100, "State must be at most 100 characters."),
  postalCode: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, "Pincode must be a valid 6-digit number."),
});

export const createAddressSchema = shippingAddressSchema.extend({
  isDefault: z.boolean().optional().default(false),
});

export const createOrderSchema = z
  .object({
    items: z
      .array(cartItemInputSchema)
      .min(1, "Your cart is empty.")
      .max(50, "Cannot order more than 50 distinct items at once."),
    paymentMethod: z.enum(["COD", "RAZORPAY"]),
    addressId: z
      .string()
      .trim()
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
    shippingAddress: shippingAddressSchema.optional(),
    saveAddress: z.boolean().optional().default(true),
  })
  .refine((data) => Boolean(data.addressId || data.shippingAddress), {
    message: "Please select a saved address or enter a shipping address.",
    path: ["shippingAddress"],
  });

export type ShippingAddressInput = z.infer<typeof shippingAddressSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
