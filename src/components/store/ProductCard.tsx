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
    <article className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-sm">
      <div>
        <Link href={`/products/${product.slug}`} className="block">
          <ProductImage
            name={product.name}
            imageUrl={product.imageUrl}
            categoryName={product.category.name}
          />
        </Link>

        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
            {product.category.name}
          </span>
          {isOutOfStock ? (
            <span className="inline-block rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
              Out of stock
            </span>
          ) : (
            <span className="text-xs font-medium text-zinc-500">
              {product.stock} in stock
            </span>
          )}
        </div>

        <h2 className="mt-2 text-base font-semibold text-zinc-900">
          <Link
            href={`/products/${product.slug}`}
            className="hover:text-emerald-700 hover:underline"
          >
            {product.name}
          </Link>
        </h2>

        <p className="mt-1 line-clamp-2 text-sm text-zinc-600">
          {product.description}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3">
        <div>
          <span className="text-base font-bold text-zinc-900">
            {formatPaiseToINR(product.priceInPaise)}
          </span>
          <span className="ml-1 text-xs text-zinc-500">/ {product.unit}</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/products/${product.slug}`}
            className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            Details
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
