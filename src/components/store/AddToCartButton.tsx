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
            <div className="flex items-center rounded-md border border-zinc-300">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                disabled={selectedQty <= 1}
                className="px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-40"
              >
                -
              </button>
              <span className="min-w-10 px-2 text-center text-sm font-medium text-zinc-900">
                {selectedQty}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() =>
                  setSelectedQty((q) => Math.min(stock, q + 1))
                }
                disabled={selectedQty >= stock}
                className="px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-40"
              >
                +
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleAdd}
            disabled={isOutOfStock || maxReached}
            className="rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600"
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
            className={`text-xs font-medium ${
              feedback.type === "error" ? "text-red-600" : "text-emerald-700"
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
        className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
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
