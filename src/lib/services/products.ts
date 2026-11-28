import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type {
  AdminCreateProductInput,
  AdminUpdateProductInput,
} from "@/validators/admin-product";

export class ProductServiceError extends Error {
  readonly status: 400 | 404 | 409;

  constructor(status: 400 | 404 | 409, message: string) {
    super(message);
    this.name = "ProductServiceError";
    this.status = status;
  }
}

const adminProductSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  priceInPaise: true,
  unit: true,
  stock: true,
  imageUrl: true,
  isActive: true,
  categoryId: true,
  createdAt: true,
  updatedAt: true,
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
} satisfies Prisma.ProductSelect;

export type AdminProduct = Prisma.ProductGetPayload<{
  select: typeof adminProductSelect;
}>;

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

export async function getAdminProducts(filters?: {
  q?: string;
  categoryId?: string;
  status?: "all" | "active" | "inactive";
}): Promise<AdminProduct[]> {
  const where: Prisma.ProductWhereInput = {};

  if (filters?.q) {
    where.OR = [
      { name: { contains: filters.q, mode: "insensitive" } },
      { slug: { contains: filters.q, mode: "insensitive" } },
    ];
  }

  if (filters?.categoryId) {
    where.categoryId = filters.categoryId;
  }

  if (filters?.status === "active") {
    where.isActive = true;
  } else if (filters?.status === "inactive") {
    where.isActive = false;
  }

  return prisma.product.findMany({
    where,
    select: adminProductSelect,
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });
}

export async function createAdminProduct(
  input: AdminCreateProductInput
): Promise<AdminProduct> {
  const category = await prisma.category.findUnique({
    where: { id: input.categoryId },
    select: { id: true },
  });

  if (!category) {
    throw new ProductServiceError(400, "Selected category does not exist.");
  }

  try {
    return await prisma.product.create({
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description,
        priceInPaise: input.priceInPaise,
        unit: input.unit,
        stock: input.stock,
        imageUrl: input.imageUrl ?? null,
        isActive: input.isActive ?? true,
        categoryId: input.categoryId,
      },
      select: adminProductSelect,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ProductServiceError(
        409,
        "A product with this slug already exists."
      );
    }
    throw error;
  }
}

export async function updateAdminProduct(
  id: string,
  input: AdminUpdateProductInput
): Promise<AdminProduct> {
  const existing = await prisma.product.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new ProductServiceError(404, "Product not found.");
  }

  if (input.categoryId !== undefined) {
    const category = await prisma.category.findUnique({
      where: { id: input.categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new ProductServiceError(400, "Selected category does not exist.");
    }
  }

  try {
    return await prisma.product.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.priceInPaise !== undefined
          ? { priceInPaise: input.priceInPaise }
          : {}),
        ...(input.unit !== undefined ? { unit: input.unit } : {}),
        ...(input.stock !== undefined ? { stock: input.stock } : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.categoryId !== undefined
          ? { categoryId: input.categoryId }
          : {}),
      },
      select: adminProductSelect,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ProductServiceError(
        409,
        "A product with this slug already exists."
      );
    }
    throw error;
  }
}

export async function deleteOrDeactivateAdminProduct(id: string): Promise<{
  action: "deleted" | "deactivated";
  product?: AdminProduct;
}> {
  const existing = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      _count: {
        select: {
          orderItems: true,
          leads: true,
        },
      },
    },
  });

  if (!existing) {
    throw new ProductServiceError(404, "Product not found.");
  }

  if (existing._count.orderItems > 0 || existing._count.leads > 0) {
    const deactivated = await prisma.product.update({
      where: { id },
      data: { isActive: false },
      select: adminProductSelect,
    });
    return { action: "deactivated", product: deactivated };
  }

  await prisma.product.delete({ where: { id } });
  return { action: "deleted" };
}
