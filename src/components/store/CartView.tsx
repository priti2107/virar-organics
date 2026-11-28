"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/store/CartProvider";
import { ProductImage } from "@/components/store/ProductImage";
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
        <div className="h-28 animate-pulse rounded-2xl border border-stone-200 bg-white/80" />
        <div className="h-28 animate-pulse rounded-2xl border border-stone-200 bg-white/80" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-stone-200 bg-white p-10 text-center shadow-xs sm:p-14">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-800">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-6 w-6"
          >
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
            <path d="M3 6h18" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-stone-900">Your cart is empty</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-600">
          Explore our certified organic grains, cold-pressed oils, spices, and
          natural sweeteners to start building your pantry order.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-emerald-800 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Browse products
          </Link>
          <Link
            href="/bulk-enquiry"
            className="rounded-full border border-stone-300 bg-white px-6 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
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
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {summary?.hasIssues && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          One or more items in your cart have stock or availability changes.
          Please adjust quantities or remove unavailable items.
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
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
                className="flex flex-col gap-4 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs transition-shadow hover:shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex items-start gap-4">
                  <ProductImage
                    name={product?.name ?? "Organic product"}
                    imageUrl={product?.imageUrl ?? null}
                    categoryName={product?.categoryName ?? "Organic"}
                    size="thumb"
                  />

                  <div className="space-y-1">
                    {product && product.isActive ? (
                      <Link
                        href={`/products/${product.slug}`}
                        className="text-base font-semibold text-stone-900 transition-colors hover:text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                      >
                        {product.name}
                      </Link>
                    ) : (
                      <p className="text-base font-semibold text-stone-900">
                        {product?.name ?? "Unavailable Product"}
                      </p>
                    )}

                    {product ? (
                      <p className="text-sm font-medium text-stone-700">
                        {formatPaiseToINR(product.priceInPaise)}{" "}
                        <span className="text-xs font-normal text-stone-500">
                          / {product.unit}
                        </span>
                      </p>
                    ) : null}

                    {line.message ? (
                      <p className="text-xs font-medium text-red-600">
                        {line.message}
                      </p>
                    ) : (
                      <p className="text-xs text-stone-500">
                        {maxStock} available in stock
                      </p>
                    )}

                    {line.status === "INSUFFICIENT_STOCK" && maxStock > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(line.productId, maxStock, maxStock)
                        }
                        className="text-xs font-semibold text-emerald-800 hover:underline"
                      >
                        Adjust quantity to {maxStock}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-5 sm:justify-end">
                  <div className="inline-flex items-center rounded-xl border border-stone-300 bg-stone-50/50">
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
                      className="px-3 py-1.5 text-sm font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                    >
                      −
                    </button>
                    <span className="min-w-9 px-2 text-center text-sm font-semibold text-stone-900">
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
                      className="px-3 py-1.5 text-sm font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                    >
                      +
                    </button>
                  </div>

                  <div className="min-w-24 text-right">
                    <p className="text-base font-bold text-stone-900">
                      {formatPaiseToINR(line.lineTotalInPaise)}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeItem(line.productId)}
                      className="mt-1 text-xs font-medium text-red-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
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
              className="text-sm font-semibold text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              ← Continue shopping
            </Link>
            <button
              type="button"
              onClick={clearCart}
              className="text-sm font-medium text-stone-500 transition-colors hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            >
              Clear cart
            </button>
          </div>
        </div>

        <aside className="h-fit rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs lg:col-span-4 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-stone-900">Order Summary</h2>

          <dl className="mt-4 space-y-2.5 border-b border-stone-100 pb-4 text-sm">
            <div className="flex justify-between text-stone-600">
              <dt>Available items</dt>
              <dd className="font-semibold text-stone-900">
                {summary?.totalAvailableItems ?? 0}
              </dd>
            </div>
            <div className="flex justify-between text-stone-600">
              <dt>Subtotal</dt>
              <dd className="font-semibold text-stone-900">
                {formatPaiseToINR(summary?.subtotalInPaise ?? 0)}
              </dd>
            </div>
            <div className="flex justify-between text-stone-600">
              <dt>Pricing source</dt>
              <dd className="font-semibold text-emerald-800">
                Live server rates
              </dd>
            </div>
          </dl>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-base font-semibold text-stone-900">Total</span>
            <span className="text-2xl font-bold tracking-tight text-stone-900">
              {formatPaiseToINR(summary?.subtotalInPaise ?? 0)}
            </span>
          </div>

          <div className="mt-6 space-y-2.5">
            {summary?.hasIssues ? (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                Please resolve the stock/availability notices on your cart items
                before proceeding to checkout.
              </p>
            ) : (
              <Link
                href="/checkout"
                className="block w-full rounded-xl bg-emerald-800 px-4 py-3 text-center text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                Proceed to Checkout
              </Link>
            )}
            <p className="text-center text-xs text-stone-500">
              All prices and stock are verified live on the server.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
