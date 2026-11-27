import { NextResponse } from "next/server";
import { authErrorResponse, requireAuth } from "@/lib/rbac";

export async function GET() {
  try {
    const user = await requireAuth();
    return NextResponse.json({ user });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
