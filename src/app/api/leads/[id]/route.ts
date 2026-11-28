import { NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/http";
import { authErrorResponse, requireStaff } from "@/lib/rbac";
import { getLeadById, updateLeadById } from "@/lib/services/leads";
import { updateLeadSchema } from "@/validators/lead";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireStaff();
    const { id } = await context.params;

    const lead = await getLeadById(id.trim());
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    return NextResponse.json({ lead });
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
    await requireStaff();
    const { id } = await context.params;

    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) return parsedBody.response;

    const parsed = updateLeadSchema.safeParse(parsedBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid lead update.",
        },
        { status: 400 }
      );
    }

    const followUpDate =
      parsed.data.followUpDate === undefined
        ? undefined
        : parsed.data.followUpDate === null
          ? null
          : new Date(parsed.data.followUpDate);

    const lead = await updateLeadById(id.trim(), {
      status: parsed.data.status,
      followUpDate,
    });

    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    return NextResponse.json({ lead });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
