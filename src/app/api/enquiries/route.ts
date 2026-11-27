import { LeadStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { bulkEnquirySchema } from "@/validators/enquiry";

const DUPLICATE_WINDOW_MS = 60_000;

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

  const parsed = bulkEnquirySchema.safeParse(body);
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

  const { name, email, phone, productId, requestedQuantity, message } =
    parsed.data;
  let resolvedProductName = parsed.data.productName;

  if (productId) {
    const product = await prisma.product.findFirst({
      where: { id: productId, isActive: true },
      select: { id: true, name: true },
    });

    if (!product) {
      return NextResponse.json(
        { error: "Selected product does not exist or is unavailable." },
        { status: 400 }
      );
    }
    resolvedProductName = product.name;
  }

  const duplicateSince = new Date(Date.now() - DUPLICATE_WINDOW_MS);
  const recentDuplicate = await prisma.lead.findFirst({
    where: {
      email,
      productName: resolvedProductName,
      requestedQuantity,
      message: message ?? null,
      status: LeadStatus.NEW,
      createdAt: { gte: duplicateSince },
    },
    select: { id: true, createdAt: true },
  });

  if (recentDuplicate) {
    return NextResponse.json(
      {
        error:
          "A matching bulk enquiry was already submitted just now. Our team will reach out shortly.",
        leadId: recentDuplicate.id,
      },
      { status: 409 }
    );
  }

  const session = await auth();

  const lead = await prisma.lead.create({
    data: {
      name,
      email,
      phone,
      productId: productId ?? null,
      productName: resolvedProductName,
      requestedQuantity,
      message: message ?? null,
      status: LeadStatus.NEW,
      userId: session?.user?.id ?? null,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      productId: true,
      productName: true,
      requestedQuantity: true,
      message: true,
      status: true,
      createdAt: true,
    },
  });

  return NextResponse.json(
    {
      lead,
      message: "Thank you! Your bulk enquiry has been received.",
    },
    { status: 201 }
  );
}
