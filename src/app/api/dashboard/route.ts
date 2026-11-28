import { NextResponse } from "next/server";
import { authErrorResponse, requireAdmin } from "@/lib/rbac";
import { getDashboardMetrics } from "@/lib/services/dashboard";

export async function GET() {
  try {
    await requireAdmin();
    const metrics = await getDashboardMetrics();
    return NextResponse.json({ metrics });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
