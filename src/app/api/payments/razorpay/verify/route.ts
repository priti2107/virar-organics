import { PaymentMethod, PaymentStatus, Role } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyRazorpayPaymentSignature } from "@/lib/razorpay";
import {
  authErrorResponse,
  requireOwnership,
  requireRole,
} from "@/lib/rbac";
import { razorpayVerifySchema } from "@/validators/payment";

/**
 * Verifies Razorpay Checkout's client callback signature.
 *
 * IMPORTANT: Passing client signature verification only transitions Payment
 * from PENDING -> AUTHORIZED and stores the signature for auditing. It NEVER
 * marks Order as PAID or Payment as CAPTURED — the signed Razorpay webhook is
 * the sole authoritative confirmation source.
 */
export async function POST(request: Request) {
  try {
    const user = await requireRole([Role.CUSTOMER, Role.ADMIN]);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = razorpayVerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid verification payload.",
        },
        { status: 400 }
      );
    }

    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } =
      parsed.data;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payment: true },
    });

    if (!order || !order.payment) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    requireOwnership(user, order.userId, { allowAdmin: true });

    if (
      order.paymentMethod !== PaymentMethod.RAZORPAY ||
      order.payment.razorpayOrderId !== razorpayOrderId
    ) {
      return NextResponse.json(
        { error: "Payment order mismatch." },
        { status: 400 }
      );
    }

    const isValid = verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid Razorpay payment signature." },
        { status: 400 }
      );
    }

    // Never overwrite CAPTURED/FAILED/REFUNDED, and never mark Order as PAID here
    await prisma.payment.updateMany({
      where: {
        id: order.payment.id,
        status: PaymentStatus.PENDING,
      },
      data: {
        status: PaymentStatus.AUTHORIZED,
        razorpayPaymentId,
        razorpaySignature,
      },
    });

    const refreshed = await prisma.payment.findUnique({
      where: { id: order.payment.id },
      select: { status: true },
    });

    return NextResponse.json({
      verified: true,
      orderStatus: order.status,
      paymentStatus: refreshed?.status ?? order.payment.status,
      message:
        "Payment signature verified. Final order confirmation is completed via payment webhook.",
    });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
