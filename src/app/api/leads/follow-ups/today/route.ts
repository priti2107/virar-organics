import { NextResponse } from "next/server";
import { authErrorResponse, requireStaff } from "@/lib/rbac";
import { getTodaysFollowUps } from "@/lib/services/leads";

export async function GET() {
  try {
    await requireStaff();
    const leads = await getTodaysFollowUps();
    return NextResponse.json({ leads });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
