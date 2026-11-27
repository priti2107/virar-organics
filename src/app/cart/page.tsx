import type { Metadata } from "next";
import { CartView } from "@/components/store/CartView";

export const metadata: Metadata = {
  title: "Shopping Cart | Virar Organics",
  description: "Review your Virar Organics shopping cart and quantities.",
};

export default function CartPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 space-y-1 border-b border-zinc-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
          Shopping Cart
        </h1>
        <p className="text-sm text-zinc-600">
          Review items, update quantities, and verify live product availability.
        </p>
      </div>

      <CartView />
    </section>
  );
}
