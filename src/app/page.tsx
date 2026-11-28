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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <section className="relative overflow-hidden rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-[#F3F8F1] via-[#FAF9F5] to-[#EFECE3] p-6 shadow-xs sm:p-10 lg:p-12">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-800/15 bg-white/80 px-3.5 py-1 text-xs font-semibold tracking-wider text-emerald-900 uppercase shadow-2xs backdrop-blur-xs">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Direct From Certified Farms
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-5xl sm:leading-[1.1]">
                Pure Food.{" "}
                <span className="text-emerald-800">Naturally Better.</span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
                Unpolished heirloom grains, slow wood-pressed oils, vibrant
                single-origin spices, and raw forest sweeteners crafted for
                everyday kitchens.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#catalog"
                className="inline-flex items-center justify-center rounded-full bg-emerald-800 px-6 py-3 text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                Shop Now
              </a>
              <Link
                href="/bulk-enquiry"
                className="inline-flex items-center justify-center rounded-full border border-stone-300 bg-white/90 px-6 py-3 text-sm font-semibold text-stone-800 transition-colors hover:border-emerald-800/40 hover:bg-emerald-50/70 hover:text-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                Bulk Enquiry
              </Link>
            </div>

            <dl className="grid grid-cols-3 gap-4 border-t border-stone-200/80 pt-5 text-xs sm:text-sm">
              <div>
                <dt className="font-semibold text-stone-900">100% Traceable</dt>
                <dd className="text-stone-500">Single-origin harvests</dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-900">Wood-Pressed</dt>
                <dd className="text-stone-500">Cold-extracted oils</dd>
              </div>
              <div>
                <dt className="font-semibold text-stone-900">Zero Additives</dt>
                <dd className="text-stone-500">Minimal processing</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-stone-200/80 bg-stone-100 shadow-md lg:aspect-[5/4]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-organics.jpg"
                alt="Freshly harvested organic grains, wood-pressed oils, golden turmeric, and raw forest honey from Virar Organics"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section id="catalog" className="mt-12 scroll-mt-24">
        <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">
              Explore Our Pantry
            </h2>
            <p className="text-sm text-stone-600">
              Search by staple or filter across our curated organic categories.
            </p>
          </div>
        </div>

        <Suspense fallback={<CatalogSkeleton />}>
          <StorefrontCatalog searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}
