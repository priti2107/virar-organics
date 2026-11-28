import { NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/http";
import { authErrorResponse, requireStaff } from "@/lib/rbac";
import { addNoteToLead } from "@/lib/services/leads";
import { createLeadNoteSchema } from "@/validators/lead";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireStaff();
    const { id } = await context.params;

    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) return parsedBody.response;

    const parsed = createLeadNoteSchema.safeParse(parsedBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid note payload.",
        },
        { status: 400 }
      );
    }

    const note = await addNoteToLead({
      leadId: id.trim(),
      authorId: user.id,
      content: parsed.data.content,
    });

    if (!note) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
