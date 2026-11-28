import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCartButton } from "@/components/store/AddToCartButton";
import { ProductImage } from "@/components/store/ProductImage";
import { formatPaiseToINR } from "@/lib/currency";
import { getActiveProductBySlugOrId } from "@/lib/services/products";

export const metadata: Metadata = {
  title: "Product Details | Virar Organics",
  description: "Explore organic product details and live stock availability.",
};

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getActiveProductBySlugOrId(slug);

  if (!product) {
    notFound();
  }

  const isOutOfStock = product.stock <= 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-sm text-stone-500"
        >
          <Link
            href="/"
            className="transition-colors hover:text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Store
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/?category=${product.category.slug}`}
            className="transition-colors hover:text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            {product.category.name}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate font-medium text-stone-900">
            {product.name}
          </span>
        </nav>

        <Link
          href="/"
          className="text-xs font-semibold text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          ← Back to Store
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 rounded-3xl border border-stone-200/90 bg-white p-5 shadow-xs sm:p-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-stone-100 bg-stone-50">
            <ProductImage
              name={product.name}
              imageUrl={product.imageUrl}
              categoryName={product.category.name}
              size="detail"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-6 lg:col-span-6">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/?category=${product.category.slug}`}
                className="rounded-full border border-emerald-800/15 bg-emerald-50/80 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-900 uppercase transition-colors hover:bg-emerald-100"
              >
                {product.category.name}
              </Link>

              {isOutOfStock ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
                  Out of stock
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50/60 px-3 py-1 text-xs font-medium text-emerald-900">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  In stock ({product.stock} available)
                </span>
              )}
            </div>

            <div className="space-y-3">
              <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
                {product.name}
              </h1>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-tight text-stone-900">
                  {formatPaiseToINR(product.priceInPaise)}
                </span>
                <span className="text-sm font-medium text-stone-500">
                  per {product.unit}
                </span>
              </div>
            </div>

            <div className="border-t border-stone-100 pt-5">
              <h2 className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
                Product description
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-stone-600 sm:text-base">
                {product.description}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-stone-100 bg-[#FAF9F5] p-4 text-xs sm:text-sm">
              <div>
                <dt className="text-stone-500">Pack Size</dt>
                <dd className="mt-0.5 font-semibold text-stone-900">
                  {product.unit}
                </dd>
              </div>
              <div>
                <dt className="text-stone-500">Sourcing</dt>
                <dd className="mt-0.5 font-semibold text-stone-900">
                  Certified Organic
                </dd>
              </div>
            </dl>
          </div>

          <div className="space-y-4 border-t border-stone-100 pt-5">
            <AddToCartButton
              productId={product.id}
              stock={product.stock}
              variant="detail"
            />

            {isOutOfStock ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                This item is currently out of stock. Please check back soon.
              </p>
            ) : (
              <p className="text-xs text-stone-500">
                Fresh stock ready to dispatch from Virar Organics. Looking for
                wholesale cases?{" "}
                <Link
                  href="/bulk-enquiry"
                  className="font-semibold text-emerald-800 hover:underline"
                >
                  Request a bulk quote
                </Link>
                .
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                ← Back to store
              </Link>
              <Link
                href="/cart"
                className="inline-flex items-center justify-center rounded-xl border border-emerald-800/30 bg-emerald-50/70 px-4 py-2 text-sm font-semibold text-emerald-900 transition-colors hover:bg-emerald-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                View Cart
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Suspense
        fallback={
          <div className="h-[460px] animate-pulse rounded-3xl border border-stone-200 bg-white/70" />
        }
      >
        <ProductDetailContent params={params} />
      </Suspense>
    </section>
  );
}
