import type { Metadata } from "next";
import { CartView } from "@/components/store/CartView";

export const metadata: Metadata = {
  title: "Shopping Cart | Virar Organics",
  description: "Review your Virar Organics shopping cart and quantities.",
};

export default function CartPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 space-y-1.5 border-b border-stone-200 pb-5">
        <span className="inline-block text-xs font-semibold tracking-wider text-emerald-800 uppercase">
          Virar Organics Pantry
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
          Shopping Cart
        </h1>
        <p className="text-sm text-stone-600">
          Review items, adjust quantities, and verify live product availability.
        </p>
      </div>

      <CartView />
    </section>
  );
}
