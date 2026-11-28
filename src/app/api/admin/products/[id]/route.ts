import { NextResponse } from "next/server";
import { parseJsonBody } from "@/lib/http";
import { authErrorResponse, requireAdmin } from "@/lib/rbac";
import {
  deleteOrDeactivateAdminProduct,
  ProductServiceError,
  updateAdminProduct,
} from "@/lib/services/products";
import { adminUpdateProductSchema } from "@/validators/admin-product";
import { productIdentifierSchema } from "@/validators/product";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();

    const { id } = await context.params;
    const parsedId = productIdentifierSchema.safeParse(id);
    if (!parsedId.success) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }

    const parsedBody = await parseJsonBody(request);
    if (!parsedBody.ok) return parsedBody.response;

    const parsed = adminUpdateProductSchema.safeParse(parsedBody.data);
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

    const product = await updateAdminProduct(parsedId.data, parsed.data);
    return NextResponse.json({ product });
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

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();

    const { id } = await context.params;
    const parsedId = productIdentifierSchema.safeParse(id);
    if (!parsedId.success) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }

    const result = await deleteOrDeactivateAdminProduct(parsedId.data);
    return NextResponse.json(result);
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
