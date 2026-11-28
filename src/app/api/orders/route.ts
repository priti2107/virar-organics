import { PaymentMethod, Role } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  getPublicRazorpayKeyId,
  isRazorpayConfigured,
} from "@/lib/razorpay";
import { authErrorResponse, requireRole } from "@/lib/rbac";
import {
  createOrder,
  getAllOrders,
  getOrdersForUser,
  OrderCreationError,
} from "@/lib/services/orders";
import { createOrderSchema } from "@/validators/order";

export async function GET() {
  try {
    const user = await requireRole([Role.CUSTOMER, Role.ADMIN]);

    const orders =
      user.role === Role.ADMIN
        ? await getAllOrders()
        : await getOrdersForUser(user.id);

    return NextResponse.json({ orders });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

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

    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid order request.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const method =
      parsed.data.paymentMethod === "RAZORPAY"
        ? PaymentMethod.RAZORPAY
        : PaymentMethod.COD;

    if (method === PaymentMethod.RAZORPAY && !isRazorpayConfigured()) {
      return NextResponse.json(
        {
          error:
            "Razorpay TEST mode credentials are not configured on the server.",
        },
        { status: 503 }
      );
    }

    const order = await createOrder({
      userId: user.id,
      items: parsed.data.items,
      paymentMethod: method,
      addressId: parsed.data.addressId,
      shippingAddress: parsed.data.shippingAddress,
      saveAddress: parsed.data.saveAddress,
    });

    if (method === PaymentMethod.RAZORPAY) {
      const publicKeyId = getPublicRazorpayKeyId();
      if (!order.payment?.razorpayOrderId || !publicKeyId) {
        return NextResponse.json(
          { error: "Unable to prepare Razorpay checkout session." },
          { status: 502 }
        );
      }

      return NextResponse.json(
        {
          order,
          razorpay: {
            keyId: publicKeyId,
            orderId: order.payment.razorpayOrderId,
            amountInPaise: order.totalAmountInPaise,
            currency: "INR",
          },
        },
        { status: 201 }
      );
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;

    if (error instanceof OrderCreationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    throw error;
  }
}
