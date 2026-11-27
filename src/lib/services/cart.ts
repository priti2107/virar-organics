import { prisma } from "@/lib/prisma";
import type { CartItemInput } from "@/validators/cart";

export type CartLineStatus =
  | "AVAILABLE"
  | "INSUFFICIENT_STOCK"
  | "OUT_OF_STOCK"
  | "UNAVAILABLE";

export interface ValidatedCartLine {
  productId: string;
  requestedQuantity: number;
  effectiveQuantity: number;
  status: CartLineStatus;
  message: string | null;
  product: {
    id: string;
    name: string;
    slug: string;
    unit: string;
    priceInPaise: number;
    stock: number;
    imageUrl: string | null;
    isActive: boolean;
    categoryName: string;
  } | null;
  lineTotalInPaise: number;
}

export interface ValidatedCartSummary {
  lines: ValidatedCartLine[];
  totalAvailableItems: number;
  subtotalInPaise: number;
  hasIssues: boolean;
}

export async function validateCartItems(
  rawItems: CartItemInput[]
): Promise<ValidatedCartSummary> {
  if (rawItems.length === 0) {
    return {
      lines: [],
      totalAvailableItems: 0,
      subtotalInPaise: 0,
      hasIssues: false,
    };
  }

  // Merge duplicate productId entries safely
  const merged = new Map<string, number>();
  for (const item of rawItems) {
    merged.set(
      item.productId,
      (merged.get(item.productId) ?? 0) + item.quantity
    );
  }

  const productIds = Array.from(merged.keys());
  const dbProducts = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: {
      id: true,
      name: true,
      slug: true,
      unit: true,
      priceInPaise: true,
      stock: true,
      imageUrl: true,
      isActive: true,
      category: { select: { name: true } },
    },
  });

  const productMap = new Map(dbProducts.map((p) => [p.id, p]));

  const lines: ValidatedCartLine[] = [];
  let totalAvailableItems = 0;
  let subtotalInPaise = 0;
  let hasIssues = false;

  for (const [productId, requestedQuantity] of merged.entries()) {
    const product = productMap.get(productId);

    if (!product || !product.isActive) {
      hasIssues = true;
      lines.push({
        productId,
        requestedQuantity,
        effectiveQuantity: 0,
        status: "UNAVAILABLE",
        message: "This product is no longer available.",
        product: product
          ? {
              id: product.id,
              name: product.name,
              slug: product.slug,
              unit: product.unit,
              priceInPaise: product.priceInPaise,
              stock: 0,
              imageUrl: product.imageUrl,
              isActive: product.isActive,
              categoryName: product.category.name,
            }
          : null,
        lineTotalInPaise: 0,
      });
      continue;
    }

    const publicInfo = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      unit: product.unit,
      priceInPaise: product.priceInPaise,
      stock: product.stock,
      imageUrl: product.imageUrl,
      isActive: product.isActive,
      categoryName: product.category.name,
    };

    if (product.stock <= 0) {
      hasIssues = true;
      lines.push({
        productId,
        requestedQuantity,
        effectiveQuantity: 0,
        status: "OUT_OF_STOCK",
        message: "Currently out of stock.",
        product: publicInfo,
        lineTotalInPaise: 0,
      });
      continue;
    }

    if (requestedQuantity > product.stock) {
      hasIssues = true;
      const effectiveQuantity = product.stock;
      const lineTotalInPaise = product.priceInPaise * effectiveQuantity;
      totalAvailableItems += effectiveQuantity;
      subtotalInPaise += lineTotalInPaise;

      lines.push({
        productId,
        requestedQuantity,
        effectiveQuantity,
        status: "INSUFFICIENT_STOCK",
        message: `Only ${product.stock} available in stock.`,
        product: publicInfo,
        lineTotalInPaise,
      });
      continue;
    }

    const lineTotalInPaise = product.priceInPaise * requestedQuantity;
    totalAvailableItems += requestedQuantity;
    subtotalInPaise += lineTotalInPaise;

    lines.push({
      productId,
      requestedQuantity,
      effectiveQuantity: requestedQuantity,
      status: "AVAILABLE",
      message: null,
      product: publicInfo,
      lineTotalInPaise,
    });
  }

  return {
    lines,
    totalAvailableItems,
    subtotalInPaise,
    hasIssues,
  };
}
