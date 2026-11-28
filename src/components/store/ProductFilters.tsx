"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PublicCategory } from "@/lib/services/products";

interface ProductFiltersProps {
  categories: PublicCategory[];
  currentQuery?: string;
  currentCategory?: string;
}

function buildFilterUrl(q?: string, category?: string): string {
  const params = new URLSearchParams();
  if (q && q.trim().length > 0) {
    params.set("q", q.trim());
  }
  if (category && category.trim().length > 0) {
    params.set("category", category.trim());
  }
  const queryString = params.toString();
  return queryString ? `/?${queryString}` : "/";
}

export function ProductFilters({
  categories,
  currentQuery = "",
  currentCategory,
}: ProductFiltersProps) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(currentQuery);

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(buildFilterUrl(searchInput, currentCategory));
  }

  function handleClearSearch() {
    setSearchInput("");
    router.push(buildFilterUrl(undefined, currentCategory));
  }

  const hasActiveFilters = Boolean(currentQuery || currentCategory);

  return (
    <div className="space-y-4 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-2xs sm:p-5">
      <form
        onSubmit={handleSearchSubmit}
        role="search"
        className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <label htmlFor="product-search" className="sr-only">
            Search organic products
          </label>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            id="product-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search products by name (e.g. rice, oil, honey)..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50/70 py-2.5 pr-4 pl-10 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Search
          </button>
          {currentQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              Clear
            </button>
          )}
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3.5">
        <Link
          href={buildFilterUrl(currentQuery, undefined)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
            !currentCategory
              ? "bg-emerald-800 text-white shadow-2xs"
              : "border border-stone-200 bg-stone-50/80 text-stone-700 hover:border-emerald-800/30 hover:bg-emerald-50/60 hover:text-emerald-900"
          }`}
        >
          All categories
        </Link>

        {categories.map((category) => {
          const isSelected = currentCategory === category.slug;
          return (
            <Link
              key={category.id}
              href={buildFilterUrl(
                currentQuery,
                isSelected ? undefined : category.slug
              )}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                isSelected
                  ? "bg-emerald-800 text-white shadow-2xs"
                  : "border border-stone-200 bg-stone-50/80 text-stone-700 hover:border-emerald-800/30 hover:bg-emerald-50/60 hover:text-emerald-900"
              }`}
            >
              {category.name}
            </Link>
          );
        })}

        {hasActiveFilters && (
          <Link
            href="/"
            className="ml-auto text-xs font-semibold text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Clear all filters
          </Link>
        )}
      </div>
    </div>
  );
}
