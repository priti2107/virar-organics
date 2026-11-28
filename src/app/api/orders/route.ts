import { Role } from "@prisma/client";
import { NextResponse } from "next/server";
import { authErrorResponse, requireRole } from "@/lib/rbac";
import {
  createCodOrder,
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

    if (parsed.data.paymentMethod !== "COD") {
      return NextResponse.json(
        {
          error:
            "Razorpay online payment is not enabled yet. Please select Cash on Delivery (COD).",
        },
        { status: 400 }
      );
    }

    const order = await createCodOrder({
      userId: user.id,
      items: parsed.data.items,
      addressId: parsed.data.addressId,
      shippingAddress: parsed.data.shippingAddress,
      saveAddress: parsed.data.saveAddress,
    });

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
