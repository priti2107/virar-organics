import { OrderStatus } from "@prisma/client";
import { z } from "zod";

export const adminUpdateOrderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  cancellationReason: z
    .string()
    .trim()
    .max(300, "Cancellation reason must be at most 300 characters.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type AdminUpdateOrderStatusInput = z.infer<
  typeof adminUpdateOrderStatusSchema
>;
