import { NextRequest, NextResponse } from "next/server";
import { authErrorResponse, requireStaff } from "@/lib/rbac";
import { getLeads } from "@/lib/services/leads";
import { leadQuerySchema } from "@/validators/lead";

export async function GET(request: NextRequest) {
  try {
    await requireStaff();

    const { searchParams } = request.nextUrl;
    const parsed = leadQuerySchema.safeParse({
      q: searchParams.get("q") ?? undefined,
      status: searchParams.get("status") || undefined,
      followUp: searchParams.get("followUp") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid lead filter parameters.",
        },
        { status: 400 }
      );
    }

    const leads = await getLeads(parsed.data);
    return NextResponse.json({ leads });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
