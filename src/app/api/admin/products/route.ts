import { NextRequest, NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/http";
import { authErrorResponse, requireAdmin } from "@/lib/rbac";
import {
  createAdminProduct,
  getAdminProducts,
  ProductServiceError,
} from "@/lib/services/products";
import {
  adminCreateProductSchema,
  adminProductQuerySchema,
} from "@/validators/admin-product";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();

    const { searchParams } = request.nextUrl;
    const parsed = adminProductQuerySchema.safeParse({
      q: searchParams.get("q") ?? undefined,
      categoryId: searchParams.get("categoryId") ?? undefined,
      status: searchParams.get("status") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid product query parameters.",
        },
        { status: 400 }
      );
    }

    const products = await getAdminProducts(parsed.data);
    return NextResponse.json({ products });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;
    throw error;
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();

    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) return parsedBody.response;

    const parsed = adminCreateProductSchema.safeParse(parsedBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Validation failed.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const product = await createAdminProduct(parsed.data);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    const authRes = authErrorResponse(error);
    if (authRes) return authRes;

    if (error instanceof ProductServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    throw error;
  }
}
