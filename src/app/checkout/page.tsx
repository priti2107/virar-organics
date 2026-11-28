import { Role } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isRazorpayConfigured } from "@/lib/razorpay";

export const metadata: Metadata = {
  title: "Checkout | Virar Organics",
  description: "Complete your Virar Organics order.",
};

async function CheckoutContent() {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    redirect("/login?callbackUrl=/checkout");
  }

  if (user.role === Role.SALES_EXECUTIVE) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Sales executive accounts cannot place customer orders.{" "}
        <Link href="/" className="font-semibold underline">
          Return to store
        </Link>
      </div>
    );
  }

  const savedAddresses = await prisma.address.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      fullName: true,
      phone: true,
      line1: true,
      line2: true,
      city: true,
      state: true,
      postalCode: true,
      isDefault: true,
    },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return (
    <CheckoutForm
      savedAddresses={savedAddresses}
      customerName={user.name ?? ""}
      customerEmail={user.email ?? ""}
      razorpayEnabled={isRazorpayConfigured()}
    />
  );
}

export default function CheckoutPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 space-y-1.5 border-b border-stone-200 pb-5">
        <span className="inline-block text-xs font-semibold tracking-wider text-emerald-800 uppercase">
          Secure Checkout
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
          Checkout
        </h1>
        <p className="text-sm text-stone-600">
          Confirm your delivery address and payment method to place your order.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-2xl border border-stone-200 bg-white/80" />
        }
      >
        <CheckoutContent />
      </Suspense>
    </section>
  );
}
