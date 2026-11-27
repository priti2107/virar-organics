"use client";

import Link from "next/link";
import { useCart } from "@/components/store/CartProvider";

export function CartBadgeLink() {
  const { totalItems, isHydrated } = useCart();
  const count = isHydrated ? totalItems : 0;

  return (
    <Link
      href="/cart"
      className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 px-3 py-1.5 font-medium text-zinc-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-800"
    >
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
