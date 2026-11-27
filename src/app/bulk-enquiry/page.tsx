import type { Metadata } from "next";
import { Suspense } from "react";
import { BulkEnquiryForm } from "@/components/store/BulkEnquiryForm";
import { auth } from "@/lib/auth";
import { getActiveProducts } from "@/lib/services/products";

export const metadata: Metadata = {
  title: "Bulk Order Enquiry | Virar Organics",
  description:
    "Request wholesale or bulk pricing for Virar Organics products.",
};

async function BulkEnquiryContent() {
  const [products, session] = await Promise.all([getActiveProducts(), auth()]);

  return (
    <BulkEnquiryForm
      products={products}
      defaultName={session?.user?.name ?? ""}
      defaultEmail={session?.user?.email ?? ""}
    />
  );
}

export default function BulkEnquiryPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 space-y-2 border-b border-zinc-200 pb-5">
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium tracking-wide text-emerald-800 uppercase">
          Wholesale &amp; B2B
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
          Bulk Order Enquiry
        </h1>
        <p className="text-sm text-zinc-600">
          Planning a wholesale purchase for a store, restaurant, or event?
          Share your requirements and our sales team will follow up with bulk
          pricing.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8">
        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-md bg-zinc-100" />
          }
        >
          <BulkEnquiryContent />
        </Suspense>
      </div>
    </section>
  );
}
