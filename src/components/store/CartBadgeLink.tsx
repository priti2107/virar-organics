"use client";

import Link from "next/link";
import { useCart } from "@/components/store/CartProvider";

export function CartBadgeLink() {
  const { totalItems, isHydrated } = useCart();
  const count = isHydrated ? totalItems : 0;

  return (
    <Link
      href="/cart"
      aria-label={`Shopping cart with ${count} items`}
      className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-sm font-medium text-stone-700 shadow-2xs transition-colors hover:border-emerald-300 hover:bg-emerald-50/70 hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        className="h-4 w-4 text-emerald-700"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
        />
      </svg>
      <span>Cart</span>
      <span
        data-testid="navbar-cart-count"
        className="inline-flex min-w-5 items-center justify-center rounded-full bg-emerald-700 px-1.5 py-0.5 text-xs font-semibold text-white"
      >
        {count}
      </span>
    </Link>
  );
}
