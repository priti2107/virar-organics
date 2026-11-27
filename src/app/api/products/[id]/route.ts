import { NextResponse } from "next/server";
import { getActiveProductBySlugOrId } from "@/lib/services/products";
import { productIdentifierSchema } from "@/validators/product";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const parsed = productIdentifierSchema.safeParse(id);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid product ID." },
      { status: 400 }
    );
  }

  const product = await getActiveProductBySlugOrId(parsed.data);

  if (!product) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  return NextResponse.json({ product });
}
