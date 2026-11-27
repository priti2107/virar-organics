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
    <div className="space-y-4">
      <form
        onSubmit={handleSearchSubmit}
        role="search"
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <label htmlFor="product-search" className="sr-only">
            Search organic products
          </label>
          <input
            id="product-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search products by name (e.g. rice, oil, honey)..."
            className="w-full rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
          >
            Search
          </button>
          {currentQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Clear
            </button>
          )}
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={buildFilterUrl(currentQuery, undefined)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
            !currentCategory
              ? "bg-emerald-700 text-white"
              : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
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
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                isSelected
                  ? "bg-emerald-700 text-white"
                  : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
              }`}
            >
              {category.name}
            </Link>
          );
        })}

        {hasActiveFilters && (
          <Link
            href="/"
            className="ml-auto text-xs font-medium text-emerald-700 hover:underline"
          >
            Clear all filters
          </Link>
        )}
      </div>
    </div>
  );
}
