import { NextRequest, NextResponse } from "next/server";
import { POST as adminCreateProductPost } from "@/app/api/admin/products/route";
import { getActiveProducts } from "@/lib/services/products";
import { productQuerySchema } from "@/validators/product";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const parsed = productQuerySchema.safeParse({
    q: searchParams.get("q") ?? undefined,
    category: searchParams.get("category") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid query parameters.",
      },
      { status: 400 }
    );
  }

  const products = await getActiveProducts({
    q: parsed.data.q,
    categorySlug: parsed.data.category,
  });

  return NextResponse.json({ products });
}

export const POST = adminCreateProductPost;
