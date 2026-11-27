import { NextResponse } from "next/server";
import { validateCartItems } from "@/lib/services/cart";
import { cartValidateSchema } from "@/validators/cart";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = cartValidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid cart payload.",
      },
      { status: 400 }
    );
  }

  const summary = await validateCartItems(parsed.data.items);
  return NextResponse.json(summary);
}
