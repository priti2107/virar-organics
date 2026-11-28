import { NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/http";
import { authErrorResponse, requireAdmin } from "@/lib/rbac";
import {
  getOrderById,
  OrderStatusUpdateError,
  updateOrderStatusByAdmin,
} from "@/lib/services/orders";
import { adminUpdateOrderStatusSchema } from "@/validators/admin-order";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;

    if (!id || id.trim().length === 0) {
      return NextResponse.json(
        { error: "Order ID is required." },
        { status: 400 }
      );
    }

    const order = await getOrderById(id.trim());
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;

    if (!id || id.trim().length === 0) {
      return NextResponse.json(
        { error: "Order ID is required." },
        { status: 400 }
      );
    }

    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) return parsedBody.response;

    const parsed = adminUpdateOrderStatusSchema.safeParse(parsedBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid order status update.",
        },
        { status: 400 }
      );
    }

    const result = await updateOrderStatusByAdmin({
      orderId: id.trim(),
      nextStatus: parsed.data.status,
      cancellationReason: parsed.data.cancellationReason,
    });

    return NextResponse.json(result);
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;

    if (error instanceof OrderStatusUpdateError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    throw error;
  }
}
