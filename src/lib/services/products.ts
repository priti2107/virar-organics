import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const publicProductSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  priceInPaise: true,
  unit: true,
  stock: true,
  imageUrl: true,
  categoryId: true,
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
} satisfies Prisma.ProductSelect;

export type PublicProduct = Prisma.ProductGetPayload<{
  select: typeof publicProductSelect;
}>;

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

export async function getCategories(): Promise<PublicCategory[]> {
  return prisma.category.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
    },
    orderBy: { name: "asc" },
  });
}

export async function getActiveProducts(filters?: {
  q?: string;
  categorySlug?: string;
}): Promise<PublicProduct[]> {
  const where: Prisma.ProductWhereInput = {
    isActive: true,
  };

  if (filters?.q) {
    where.name = {
      contains: filters.q,
      mode: "insensitive",
    };
  }

  if (filters?.categorySlug) {
    where.category = {
      slug: filters.categorySlug,
    };
  }

  return prisma.product.findMany({
    where,
    select: publicProductSelect,
    orderBy: [{ stock: "desc" }, { name: "asc" }],
  });
}

export async function getActiveProductBySlugOrId(
  identifier: string
): Promise<PublicProduct | null> {
  return prisma.product.findFirst({
    where: {
      isActive: true,
      OR: [{ slug: identifier }, { id: identifier }],
    },
    select: publicProductSelect,
  });
}
