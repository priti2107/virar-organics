import { NextResponse } from "next/server";
import { authErrorResponse, requireAdmin } from "@/lib/rbac";
import { getAllOrders } from "@/lib/services/orders";

export async function GET() {
  try {
    await requireAdmin();
    const orders = await getAllOrders();
    return NextResponse.json({ orders });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
