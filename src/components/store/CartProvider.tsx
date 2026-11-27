"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  addItemToList,
  CART_STORAGE_KEY,
  EMPTY_CART,
  sanitizeCartItems,
  updateItemQuantityInList,
  type CartActionResult,
  type StoredCartItem,
} from "@/lib/cart-storage";

export type { CartActionResult, StoredCartItem };

interface CartContextValue {
  items: StoredCartItem[];
  totalItems: number;
  isHydrated: boolean;
  getItemQuantity: (productId: string) => number;
  addItem: (
    productId: string,
    quantity: number,
    availableStock: number
  ) => CartActionResult;
  updateQuantity: (
    productId: string,
    quantity: number,
    availableStock?: number
  ) => CartActionResult;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

const listeners = new Set<() => void>();
let lastRawValue: string | null = null;
let lastParsedItems: StoredCartItem[] = EMPTY_CART;

function readCartSnapshot(): StoredCartItem[] {
  if (typeof window === "undefined") {
    return EMPTY_CART;
  }
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === lastRawValue) {
      return lastParsedItems;
    }
    lastRawValue = raw;
    if (!raw) {
      lastParsedItems = EMPTY_CART;
      return lastParsedItems;
    }
    lastParsedItems = sanitizeCartItems(JSON.parse(raw));
    return lastParsedItems;
  } catch {
    return EMPTY_CART;
  }
}

function getServerSnapshot(): StoredCartItem[] {
  return EMPTY_CART;
}

function emitCartChange() {
  for (const listener of listeners) {
    listener();
  }
}

function writeCartItems(items: StoredCartItem[]) {
  if (typeof window === "undefined") {
    return;
  }
  const clean = sanitizeCartItems(items);
  const serialized = JSON.stringify(clean);
  lastRawValue = serialized;
  lastParsedItems = clean;
  window.localStorage.setItem(CART_STORAGE_KEY, serialized);
  emitCartChange();
}

function subscribeToCart(listener: () => void): () => void {
  listeners.add(listener);

  function handleStorage(event: StorageEvent) {
    if (event.key === CART_STORAGE_KEY || event.key === null) {
      lastRawValue = null;
      emitCartChange();
    }
  }

  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function subscribeNoop(): () => void {
  return () => {};
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(
    subscribeToCart,
    readCartSnapshot,
    getServerSnapshot
  );
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  const getItemQuantity = useCallback(
    (productId: string) =>
      items.find((item) => item.productId === productId)?.quantity ?? 0,
    [items]
  );

  const addItem = useCallback(
    (
      productId: string,
      quantity: number,
      availableStock: number
    ): CartActionResult => {
      const { items: nextItems, result } = addItemToList(
        readCartSnapshot(),
        productId,
        quantity,
        availableStock
      );
      if (result.ok) {
        writeCartItems(nextItems);
      }
      return result;
    },
    []
  );

  const updateQuantity = useCallback(
    (
      productId: string,
      quantity: number,
      availableStock?: number
    ): CartActionResult => {
      const { items: nextItems, result } = updateItemQuantityInList(
        readCartSnapshot(),
        productId,
        quantity,
        availableStock
      );
      if (result.ok) {
        writeCartItems(nextItems);
      }
      return result;
    },
    []
  );

  const removeItem = useCallback((productId: string) => {
    const currentItems = readCartSnapshot();
    const updated = currentItems.filter((i) => i.productId !== productId);
    writeCartItems(updated);
  }, []);

  const clearCart = useCallback(() => {
    writeCartItems(EMPTY_CART);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems,
      isHydrated,
      getItemQuantity,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      totalItems,
      isHydrated,
      getItemQuantity,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
