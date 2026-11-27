import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductFilters } from "@/components/store/ProductFilters";
import { getActiveProducts, getCategories } from "@/lib/services/products";
import { productQuerySchema } from "@/validators/product";

interface StorefrontCatalogProps {
  searchParams: Promise<{ q?: string | string[]; category?: string | string[] }>;
}

async function StorefrontCatalog({ searchParams }: StorefrontCatalogProps) {
  const rawParams = await searchParams;
  const rawQ = Array.isArray(rawParams.q) ? rawParams.q[0] : rawParams.q;
  const rawCategory = Array.isArray(rawParams.category)
    ? rawParams.category[0]
    : rawParams.category;

  const parsed = productQuerySchema.safeParse({
    q: rawQ,
    category: rawCategory,
  });

  const q = parsed.success ? parsed.data.q : undefined;
  const category = parsed.success ? parsed.data.category : undefined;

  const [categories, products] = await Promise.all([
    getCategories(),
    getActiveProducts({ q, categorySlug: category }),
  ]);

  const activeCategoryObj = categories.find((c) => c.slug === category);

  return (
    <div className="space-y-6">
      <ProductFilters
        key={`${q ?? ""}::${category ?? ""}`}
        categories={categories}
        currentQuery={q}
        currentCategory={category}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-600">
        <p>
          Showing <span className="font-semibold text-zinc-900">{products.length}</span>{" "}
          {products.length === 1 ? "product" : "products"}
          {activeCategoryObj ? (
            <>
              {" "}
              in <span className="font-medium text-emerald-800">{activeCategoryObj.name}</span>
            </>
          ) : null}
          {q ? (
            <>
              {" "}
              matching &ldquo;<span className="font-medium text-zinc-900">{q}</span>&rdquo;
            </>
          ) : null}
        </p>
      </div>

      {products.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-10 text-center">
          <h2 className="text-base font-semibold text-zinc-900">
            No products found
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Try clearing your search or choosing another category.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
          >
            View all products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-10 w-full animate-pulse rounded-md bg-zinc-100" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-80 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50"
          />
        ))}
      </div>
    </div>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; category?: string | string[] }>;
}) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 space-y-2 border-b border-zinc-200 pb-6">
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium tracking-wide text-emerald-800 uppercase">
          Virar Organics Store
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
          Farm-Fresh Certified Organic Staples
        </h1>
        <p className="max-w-2xl text-sm text-zinc-600 sm:text-base">
          Unpolished grains, wood-pressed oils, single-origin spices, and raw
          natural sweeteners sourced directly from trusted organic growers.
        </p>
      </div>

      <Suspense fallback={<CatalogSkeleton />}>
        <StorefrontCatalog searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
