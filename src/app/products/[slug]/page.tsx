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
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-zinc-500">
        <Link href="/" className="hover:text-emerald-700 hover:underline">
          Store
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/?category=${product.category.slug}`}
          className="hover:text-emerald-700 hover:underline"
        >
          {product.category.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate font-medium text-zinc-800">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <ProductImage
          name={product.name}
          imageUrl={product.imageUrl}
          categoryName={product.category.name}
          size="detail"
        />

        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/?category=${product.category.slug}`}
                className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
              >
                {product.category.name}
              </Link>

              {isOutOfStock ? (
                <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                  Out of stock
                </span>
              ) : (
                <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700">
                  In stock ({product.stock} available)
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-zinc-900">
                {formatPaiseToINR(product.priceInPaise)}
              </span>
              <span className="text-sm text-zinc-500">per {product.unit}</span>
            </div>

            <div className="border-t border-zinc-200 pt-4">
              <h2 className="text-sm font-semibold text-zinc-900">
                Product description
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-600">
                {product.description}
              </p>
            </div>
          </div>

          <div className="space-y-4 border-t border-zinc-200 pt-4">
            <AddToCartButton
              productId={product.id}
              stock={product.stock}
              variant="detail"
            />

            {isOutOfStock ? (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                This item is currently out of stock. Please check back soon.
              </p>
            ) : (
              <p className="text-xs text-zinc-500">
                Fresh stock ready to ship from Virar Organics.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/"
                className="inline-block rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                ← Back to store
              </Link>
              <Link
                href="/cart"
                className="inline-block rounded-md border border-emerald-700 px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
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
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50" />
        }
      >
        <ProductDetailContent params={params} />
      </Suspense>
    </section>
  );
}
