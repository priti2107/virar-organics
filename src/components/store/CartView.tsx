"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/store/CartProvider";
import { formatPaiseToINR } from "@/lib/currency";
import type { ValidatedCartSummary } from "@/lib/services/cart";

const EMPTY_SUMMARY: ValidatedCartSummary = {
  lines: [],
  totalAvailableItems: 0,
  subtotalInPaise: 0,
  hasIssues: false,
};

export function CartView() {
  const { items, isHydrated, updateQuantity, removeItem, clearCart } =
    useCart();

  const requestKey = useMemo(() => JSON.stringify(items), [items]);
  const [validationState, setValidationState] = useState<{
    key: string;
    summary: ValidatedCartSummary | null;
    error: string | null;
  }>({
    key: "",
    summary: null,
    error: null,
  });

  useEffect(() => {
    if (!isHydrated || items.length === 0) {
      return;
    }

    const controller = new AbortController();

    fetch("/api/cart/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = (await res.json()) as ValidatedCartSummary & {
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error ?? "Failed to validate cart.");
        }
        setValidationState({
          key: requestKey,
          summary: data,
          error: null,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setValidationState({
          key: requestKey,
          summary: null,
          error:
            err instanceof Error ? err.message : "Unable to load cart details.",
        });
      });

    return () => {
      controller.abort();
    };
  }, [items, isHydrated, requestKey]);

  const isLoadingInitial =
    !isHydrated ||
    (items.length > 0 &&
      validationState.summary === null &&
      validationState.key !== requestKey);

  const summary =
    items.length === 0 ? EMPTY_SUMMARY : validationState.summary;
  const error = items.length === 0 ? null : validationState.error;

  if (isLoadingInitial) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50" />
        <div className="h-28 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-10 text-center">
        <h2 className="text-lg font-semibold text-zinc-900">
          Your cart is empty
        </h2>
        <p className="mt-2 text-sm text-zinc-600">
          Explore our certified organic grains, cold-pressed oils, spices, and
          natural sweeteners to start building your order.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
          >
            Browse products
          </Link>
          <Link
            href="/bulk-enquiry"
            className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Bulk order enquiry
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {summary?.hasIssues && (
        <div
          role="status"
          className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          One or more items in your cart have stock or availability changes.
          Please adjust quantities or remove unavailable items.
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {(summary?.lines ?? []).map((line) => {
            const product = line.product;
            const maxStock = product && product.isActive ? product.stock : 0;
            const canIncrease =
              line.status !== "UNAVAILABLE" &&
              line.status !== "OUT_OF_STOCK" &&
              line.requestedQuantity < maxStock;

            return (
              <div
                key={line.productId}
                className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-emerald-100 bg-emerald-50/60">
                    {product?.imageUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center p-2 text-center text-[11px] font-medium text-emerald-800">
                        {product?.categoryName ?? "Organic"}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    {product && product.isActive ? (
                      <Link
                        href={`/products/${product.slug}`}
                        className="text-base font-semibold text-zinc-900 hover:text-emerald-700 hover:underline"
                      >
                        {product.name}
                      </Link>
                    ) : (
                      <p className="text-base font-semibold text-zinc-900">
                        {product?.name ?? "Unavailable Product"}
                      </p>
                    )}

                    {product ? (
                      <p className="text-sm text-zinc-600">
                        {formatPaiseToINR(product.priceInPaise)}{" "}
                        <span className="text-xs text-zinc-500">
                          / {product.unit}
                        </span>
                      </p>
                    ) : null}

                    {line.message ? (
                      <p className="text-xs font-medium text-red-600">
                        {line.message}
                      </p>
                    ) : (
                      <p className="text-xs text-zinc-500">
                        {maxStock} available in stock
                      </p>
                    )}

                    {line.status === "INSUFFICIENT_STOCK" && maxStock > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(line.productId, maxStock, maxStock)
                        }
                        className="text-xs font-medium text-emerald-700 hover:underline"
                      >
                        Adjust quantity to {maxStock}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center rounded-md border border-zinc-300">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${product?.name ?? "item"}`}
                      disabled={line.requestedQuantity <= 1}
                      onClick={() =>
                        updateQuantity(
                          line.productId,
                          line.requestedQuantity - 1,
                          maxStock > 0 ? maxStock : undefined
                        )
                      }
                      className="px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-40"
                    >
                      -
                    </button>
                    <span className="min-w-9 px-2 text-center text-sm font-medium text-zinc-900">
                      {line.requestedQuantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${product?.name ?? "item"}`}
                      disabled={!canIncrease}
                      onClick={() =>
                        updateQuantity(
                          line.productId,
                          line.requestedQuantity + 1,
                          maxStock
                        )
                      }
                      className="px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>

                  <div className="min-w-24 text-right">
                    <p className="text-sm font-bold text-zinc-900">
                      {formatPaiseToINR(line.lineTotalInPaise)}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeItem(line.productId)}
                      className="mt-1 text-xs font-medium text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="flex items-center justify-between pt-2">
            <Link
              href="/"
              className="text-sm font-medium text-emerald-700 hover:underline"
            >
              ← Continue shopping
            </Link>
            <button
              type="button"
              onClick={clearCart}
              className="text-sm font-medium text-zinc-600 hover:text-red-600"
            >
              Clear cart
            </button>
          </div>
        </div>

        <aside className="h-fit rounded-xl border border-zinc-200 bg-zinc-50 p-6">
          <h2 className="text-lg font-semibold text-zinc-900">Cart Summary</h2>

          <dl className="mt-4 space-y-2 border-b border-zinc-200 pb-4 text-sm">
            <div className="flex justify-between text-zinc-600">
              <dt>Available items</dt>
              <dd className="font-medium text-zinc-900">
                {summary?.totalAvailableItems ?? 0}
              </dd>
            </div>
            <div className="flex justify-between text-zinc-600">
              <dt>Pricing source</dt>
              <dd className="font-medium text-emerald-700">Live server rates</dd>
            </div>
          </dl>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-base font-semibold text-zinc-900">Total</span>
            <span className="text-xl font-bold text-zinc-900">
              {formatPaiseToINR(summary?.subtotalInPaise ?? 0)}
            </span>
          </div>

          <div className="mt-5 space-y-2">
            {summary?.hasIssues ? (
              <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                Please resolve the stock/availability notices on your cart items
                before proceeding to checkout.
              </p>
            ) : (
              <Link
                href="/checkout"
                className="block w-full rounded-md bg-emerald-700 px-4 py-2.5 text-center text-sm font-medium text-white transition-colors hover:bg-emerald-800"
              >
                Proceed to Checkout
              </Link>
            )}
            <p className="text-center text-xs text-zinc-500">
              All prices and stock are verified live on the server.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
