"use client";

import { useState } from "react";
import { useCart } from "@/components/store/CartProvider";

interface AddToCartButtonProps {
  productId: string;
  stock: number;
  variant?: "card" | "detail";
}

export function AddToCartButton({
  productId,
  stock,
  variant = "card",
}: AddToCartButtonProps) {
  const { addItem, getItemQuantity, isHydrated } = useCart();
  const [selectedQty, setSelectedQty] = useState(1);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const inCartQty = isHydrated ? getItemQuantity(productId) : 0;
  const isOutOfStock = stock <= 0;
  const maxReached = !isOutOfStock && inCartQty >= stock;

  function handleAdd() {
    const qtyToAdd = variant === "detail" ? selectedQty : 1;
    const result = addItem(productId, qtyToAdd, stock);

    if (!result.ok) {
      setFeedback({
        type: "error",
        text: result.message ?? "Unable to add item.",
      });
      return;
    }

    setFeedback({
      type: "success",
      text: `Added (${inCartQty + qtyToAdd} in cart)`,
    });
  }

  if (variant === "detail") {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          {!isOutOfStock && (
            <div className="inline-flex items-center rounded-xl border border-stone-300 bg-white">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                disabled={selectedQty <= 1}
                className="px-3.5 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                −
              </button>
              <span className="min-w-10 px-2 text-center text-sm font-semibold text-stone-900">
                {selectedQty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() =>
                  setSelectedQty((q) => Math.min(stock, q + 1))
                }
                disabled={selectedQty >= stock}
                className="px-3.5 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-100 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                +
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleAdd}
            disabled={isOutOfStock || maxReached}
            className="flex-1 rounded-xl bg-emerald-800 px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 sm:flex-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {isOutOfStock
              ? "Out of stock"
              : maxReached
                ? `Max in cart (${inCartQty})`
                : "Add to Cart"}
          </button>
        </div>

        {feedback && (
          <p
            role="status"
            className={`text-xs font-semibold ${
              feedback.type === "error" ? "text-red-600" : "text-emerald-800"
            }`}
          >
            {feedback.text}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={handleAdd}
        disabled={isOutOfStock || maxReached}
        className="rounded-lg bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
      >
        {isOutOfStock
          ? "Out of stock"
          : maxReached
            ? `Max (${inCartQty})`
            : inCartQty > 0
              ? `Add to Cart (${inCartQty})`
              : "Add to Cart"}
      </button>

      {feedback && feedback.type === "error" && (
        <p role="alert" className="text-[11px] font-medium text-red-600">
          {feedback.text}
        </p>
      )}
    </div>
  );
}
