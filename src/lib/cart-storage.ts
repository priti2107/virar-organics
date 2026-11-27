export interface StoredCartItem {
  productId: string;
  quantity: number;
}

export interface CartActionResult {
  ok: boolean;
  message?: string;
}

export const CART_STORAGE_KEY = "virar_organics_cart_v1";
export const EMPTY_CART: StoredCartItem[] = [];

export function sanitizeCartItems(raw: unknown): StoredCartItem[] {
  if (!Array.isArray(raw)) {
    return EMPTY_CART;
  }

  const merged = new Map<string, number>();
  for (const entry of raw) {
    if (
      entry &&
      typeof entry === "object" &&
      typeof (entry as StoredCartItem).productId === "string" &&
      typeof (entry as StoredCartItem).quantity === "number"
    ) {
      const id = (entry as StoredCartItem).productId.trim();
      const qty = Math.floor((entry as StoredCartItem).quantity);
      if (id.length > 0 && Number.isFinite(qty) && qty >= 1) {
        merged.set(id, Math.min((merged.get(id) ?? 0) + qty, 1000));
      }
    }
  }

  if (merged.size === 0) {
    return EMPTY_CART;
  }

  return Array.from(merged.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

export function addItemToList(
  currentItems: StoredCartItem[],
  productId: string,
  quantity: number,
  availableStock: number
): { items: StoredCartItem[]; result: CartActionResult } {
  if (availableStock <= 0) {
    return {
      items: currentItems,
      result: { ok: false, message: "This product is out of stock." },
    };
  }

  const qtyToAdd = Math.floor(quantity);
  if (!Number.isFinite(qtyToAdd) || qtyToAdd < 1) {
    return {
      items: currentItems,
      result: { ok: false, message: "Quantity must be at least 1." },
    };
  }

  const existing = currentItems.find((i) => i.productId === productId);
  const currentQty = existing?.quantity ?? 0;
  const nextQty = currentQty + qtyToAdd;

  if (nextQty > availableStock) {
    return {
      items: currentItems,
      result: {
        ok: false,
        message:
          currentQty >= availableStock
            ? `Maximum available stock (${availableStock}) already in cart.`
            : `Only ${availableStock} available in stock.`,
      },
    };
  }

  const items = existing
    ? currentItems.map((i) =>
        i.productId === productId ? { ...i, quantity: nextQty } : i
      )
    : [...currentItems, { productId, quantity: nextQty }];

  return { items, result: { ok: true } };
}

export function updateItemQuantityInList(
  currentItems: StoredCartItem[],
  productId: string,
  quantity: number,
  availableStock?: number
): { items: StoredCartItem[]; result: CartActionResult } {
  const nextQty = Math.floor(quantity);
  if (!Number.isFinite(nextQty) || nextQty < 1) {
    return {
      items: currentItems,
      result: { ok: false, message: "Quantity cannot be less than 1." },
    };
  }

  if (typeof availableStock === "number") {
    if (availableStock <= 0) {
      return {
        items: currentItems,
        result: { ok: false, message: "This product is out of stock." },
      };
    }
    if (nextQty > availableStock) {
      return {
        items: currentItems,
        result: { ok: false, message: `Only ${availableStock} available in stock.` },
      };
    }
  }

  const exists = currentItems.some((i) => i.productId === productId);
  if (!exists) {
    return {
      items: currentItems,
      result: { ok: false, message: "Item not found in cart." },
    };
  }

  const items = currentItems.map((i) =>
    i.productId === productId ? { ...i, quantity: nextQty } : i
  );
  return { items, result: { ok: true } };
}
