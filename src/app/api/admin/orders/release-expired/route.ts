import { NextResponse } from "next/server";
import { z } from "zod";
import { authErrorResponse, requireAdmin } from "@/lib/rbac";
import { releaseExpiredRazorpayOrders } from "@/lib/services/orders";

const releaseExpiredSchema = z.object({
  expiryMinutes: z.number().int().min(5).max(10080).optional().default(30),
});

export async function POST(request: Request) {
  try {
    await requireAdmin();

    let rawBody: unknown = {};
    try {
      const text = await request.text();
      if (text.trim().length > 0) {
        rawBody = JSON.parse(text);
      }
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = releaseExpiredSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid expiryMinutes parameter.",
        },
        { status: 400 }
      );
    }

    const result = await releaseExpiredRazorpayOrders({
      expiryMinutes: parsed.data.expiryMinutes,
    });

    return NextResponse.json(result);
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}
