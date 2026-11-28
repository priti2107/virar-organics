import { Role } from "@prisma/client";
import { NextResponse } from "next/server";
import { PATCH as adminUpdateOrderPatch } from "@/app/api/admin/orders/[id]/route";
import {
  authErrorResponse,
  requireOwnership,
  requireRole,
} from "@/lib/rbac";
import { getOrderById } from "@/lib/services/orders";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole([Role.CUSTOMER, Role.ADMIN]);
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

    requireOwnership(user, order.userId, { allowAdmin: true });

    return NextResponse.json({ order });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export const PATCH = adminUpdateOrderPatch;
