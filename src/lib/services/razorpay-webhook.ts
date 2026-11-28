import { createHash } from "node:crypto";
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { RazorpayWebhookPayload } from "@/validators/payment";

export interface WebhookProcessResult {
  duplicate: boolean;
  eventId: string;
  eventType: string;
  handled: boolean;
}

export function deriveWebhookEventId(
  headerEventId: string | null,
  rawBody: string,
  payload: RazorpayWebhookPayload
): string {
  const trimmedHeader = headerEventId?.trim();
  if (trimmedHeader && trimmedHeader.length > 0) {
    return trimmedHeader;
  }

  const paymentId = payload.payload?.payment?.entity?.id ?? "unknown";
  const bodyDigest = createHash("sha256")
    .update(rawBody)
    .digest("hex")
    .slice(0, 16);
  return `${payload.event}:${paymentId}:${bodyDigest}`;
}

export async function processRazorpayWebhookEvent(params: {
  eventId: string;
  payload: RazorpayWebhookPayload;
}): Promise<WebhookProcessResult> {
  const { eventId, payload } = params;
  const eventType = payload.event;

  // Fast-path check for sequential retries
  const existing = await prisma.webhookEvent.findUnique({
    where: { eventId },
    select: { id: true },
  });

  if (existing) {
    return {
      duplicate: true,
      eventId,
      eventType,
      handled: false,
    };
  }

  try {
    const handled = await prisma.$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: {
          provider: "RAZORPAY",
          eventId,
          eventType,
          payload: payload as unknown as Prisma.InputJsonValue,
        },
      });

      const paymentEntity = payload.payload?.payment?.entity;
      const razorpayOrderId = paymentEntity?.order_id ?? null;
      const razorpayPaymentId = paymentEntity?.id ?? null;

      if (!razorpayOrderId || !razorpayPaymentId) {
        return false;
      }

      const paymentRecord = await tx.payment.findUnique({
        where: { razorpayOrderId },
        include: {
          order: {
            select: { id: true, status: true },
          },
        },
      });

      if (
        !paymentRecord ||
        paymentRecord.method !== PaymentMethod.RAZORPAY
      ) {
        return false;
      }

      if (eventType === "payment.captured" || eventType === "order.paid") {
        // Verify captured amount matches authoritative server order total
        if (
          typeof paymentEntity?.amount === "number" &&
          paymentEntity.amount !== paymentRecord.amountInPaise
        ) {
          return false;
        }

        // Prevent cancelled/refunded/shipped/delivered/already-paid orders from transitioning
        if (
          paymentRecord.status === PaymentStatus.REFUNDED ||
          paymentRecord.order.status !== OrderStatus.PENDING
        ) {
          return false;
        }

        const paymentUpdate = await tx.payment.updateMany({
          where: {
            id: paymentRecord.id,
            status: {
              in: [
                PaymentStatus.PENDING,
                PaymentStatus.AUTHORIZED,
                PaymentStatus.FAILED,
              ],
            },
          },
          data: {
            status: PaymentStatus.CAPTURED,
            razorpayPaymentId,
            paidAt: new Date(),
          },
        });

        if (paymentUpdate.count !== 1) {
          return false;
        }

        await tx.order.updateMany({
          where: {
            id: paymentRecord.orderId,
            status: OrderStatus.PENDING,
          },
          data: {
            status: OrderStatus.PAID,
          },
        });

        return true;
      }

      if (eventType === "payment.failed") {
        if (paymentRecord.order.status !== OrderStatus.PENDING) {
          return false;
        }

        const failedUpdate = await tx.payment.updateMany({
          where: {
            id: paymentRecord.id,
            status: {
              in: [PaymentStatus.PENDING, PaymentStatus.AUTHORIZED],
            },
          },
          data: {
            status: PaymentStatus.FAILED,
            razorpayPaymentId,
          },
        });

        return failedUpdate.count === 1;
      }

      return false;
    });

    return {
      duplicate: false,
      eventId,
      eventType,
      handled,
    };
  } catch (error) {
    // Unique constraint violation on WebhookEvent.eventId handles concurrent duplicate deliveries
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        duplicate: true,
        eventId,
        eventType,
        handled: false,
      };
    }
    throw error;
  }
}
