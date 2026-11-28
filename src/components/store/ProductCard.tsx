import Link from "next/link";
import { AddToCartButton } from "@/components/store/AddToCartButton";
import { ProductImage } from "@/components/store/ProductImage";
import { formatPaiseToINR } from "@/lib/currency";
import type { PublicProduct } from "@/lib/services/products";

interface ProductCardProps {
  product: PublicProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const isOutOfStock = product.stock <= 0;

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-800/25 hover:shadow-md">
      <div>
        <Link
          href={`/products/${product.slug}`}
          className="relative block overflow-hidden bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          <ProductImage
            name={product.name}
            imageUrl={product.imageUrl}
            categoryName={product.category.name}
          />
          {isOutOfStock && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-stone-900/35 backdrop-blur-[1px]">
              <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold tracking-wide text-red-700 shadow-xs">
                Out of stock
              </span>
            </div>
          )}
        </Link>

        <div className="p-5 pb-0">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-block rounded-full border border-emerald-800/15 bg-emerald-50/80 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-900 uppercase">
              {product.category.name}
            </span>
            {isOutOfStock ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
                Out of stock
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                {product.stock} in stock
              </span>
            )}
          </div>

          <h3 className="mt-3 text-base font-semibold leading-snug text-stone-900">
            <Link
              href={`/products/${product.slug}`}
              className="transition-colors hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              {product.name}
            </Link>
          </h3>

          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-stone-600">
            {product.description}
          </p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-stone-100 px-5 py-4">
        <div className="min-w-0">
          <span className="text-lg font-bold tracking-tight text-stone-900">
            {formatPaiseToINR(product.priceInPaise)}
          </span>
          <span className="ml-1 text-xs font-medium text-stone-500">
            / {product.unit}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/products/${product.slug}`}
            className="rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            View Details
          </Link>
          <AddToCartButton
            productId={product.id}
            stock={product.stock}
            variant="card"
          />
        </div>
      </div>
    </article>
  );
}
