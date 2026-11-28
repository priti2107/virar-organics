import { z } from "zod";

export const razorpayVerifySchema = z.object({
  orderId: z.string().trim().min(1, "Order ID is required."),
  razorpayOrderId: z.string().trim().min(1, "Razorpay order ID is required."),
  razorpayPaymentId: z
    .string()
    .trim()
    .min(1, "Razorpay payment ID is required."),
  razorpaySignature: z
    .string()
    .trim()
    .min(1, "Razorpay signature is required."),
});

export const razorpayWebhookPayloadSchema = z.object({
  event: z.string().min(1),
  payload: z
    .object({
      payment: z
        .object({
          entity: z
            .object({
              id: z.string().min(1),
              order_id: z.string().nullable().optional(),
              amount: z.number().int().nonnegative().optional(),
              status: z.string().optional(),
            })
            .passthrough(),
        })
        .optional(),
    })
    .passthrough()
    .optional(),
});

export type RazorpayVerifyInput = z.infer<typeof razorpayVerifySchema>;
export type RazorpayWebhookPayload = z.infer<typeof razorpayWebhookPayloadSchema>;
