"use client";

import { useMemo, useState } from "react";
import { formatPaiseToINR } from "@/lib/currency";
import type { AdminProduct, PublicCategory } from "@/lib/services/products";

interface AdminProductsManagerProps {
  initialProducts: AdminProduct[];
  categories: PublicCategory[];
}

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function AdminProductsManager({
  initialProducts,
  categories,
}: AdminProductsManagerProps) {
  const [products, setProducts] = useState<AdminProduct[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [priceInRupees, setPriceInRupees] = useState("");
  const [unit, setUnit] = useState("1 kg");
  const [stock, setStock] = useState("0");
  const [imageUrl, setImageUrl] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [isActive, setIsActive] = useState(true);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q)) {
        return false;
      }
      if (categoryFilter && p.categoryId !== categoryFilter) {
        return false;
      }
      if (statusFilter === "active" && !p.isActive) return false;
      if (statusFilter === "inactive" && p.isActive) return false;
      return true;
    });
  }, [products, search, categoryFilter, statusFilter]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setPriceInRupees("");
    setUnit("1 kg");
    setStock("0");
    setImageUrl("");
    setCategoryId(categories[0]?.id ?? "");
    setIsActive(true);
  }

  function startEdit(product: AdminProduct) {
    setError(null);
    setNotice(null);
    setShowCreateForm(true);
    setEditingId(product.id);
    setName(product.name);
    setSlug(product.slug);
    setDescription(product.description);
    setPriceInRupees((product.priceInPaise / 100).toFixed(2));
    setUnit(product.unit);
    setStock(String(product.stock));
    setImageUrl(product.imageUrl ?? "");
    setCategoryId(product.categoryId);
    setIsActive(product.isActive);
  }

  async function handleSaveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const parsedRupees = Number(priceInRupees);
    const parsedStock = Number(stock);
    if (!Number.isFinite(parsedRupees) || parsedRupees < 0) {
      setError("Please enter a valid non-negative price.");
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setError("Stock must be a whole number >= 0.");
      return;
    }

    const payload = {
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      description: description.trim(),
      priceInPaise: Math.round(parsedRupees * 100),
      unit: unit.trim(),
      stock: parsedStock,
      imageUrl: imageUrl.trim() || null,
      categoryId,
      isActive,
    };

    setSavingForm(true);
    try {
      const url = editingId
        ? `/api/admin/products/${editingId}`
        : "/api/admin/products";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        product?: AdminProduct;
      };

      if (!res.ok || !data.product) {
        setError(data.error ?? "Failed to save product.");
        return;
      }

      if (editingId) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingId ? data.product! : p))
        );
        setNotice(`Updated "${data.product.name}".`);
      } else {
        setProducts((prev) => [data.product!, ...prev]);
        setNotice(`Created "${data.product.name}".`);
      }

      resetForm();
      setShowCreateForm(false);
    } catch {
      setError("Network error while saving product.");
    } finally {
      setSavingForm(false);
    }
  }

  async function handleToggleActive(product: AdminProduct) {
    setError(null);
    setNotice(null);
    setBusyId(product.id);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !product.isActive }),
      });
      const data = (await res.json()) as {
        error?: string;
        product?: AdminProduct;
      };
      if (!res.ok || !data.product) {
        setError(data.error ?? "Failed to update product status.");
        return;
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? data.product! : p))
      );
      setNotice(
        `${data.product.name} is now ${data.product.isActive ? "active" : "inactive"}.`
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleQuickStockUpdate(product: AdminProduct, nextStock: number) {
    if (!Number.isInteger(nextStock) || nextStock < 0) return;
    setError(null);
    setNotice(null);
    setBusyId(product.id);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: nextStock }),
      });
      const data = (await res.json()) as {
        error?: string;
        product?: AdminProduct;
      };
      if (!res.ok || !data.product) {
        setError(data.error ?? "Failed to update stock.");
        return;
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? data.product! : p))
      );
      setNotice(`Updated stock for "${data.product.name}" to ${data.product.stock}.`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteOrDeactivate(product: AdminProduct) {
    setError(null);
    setNotice(null);
    setBusyId(product.id);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as {
        error?: string;
        action?: "deleted" | "deactivated";
        product?: AdminProduct;
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to remove product.");
        return;
      }

      if (data.action === "deleted") {
        setProducts((prev) => prev.filter((p) => p.id !== product.id));
        setNotice(`Deleted "${product.name}".`);
      } else if (data.product) {
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? data.product! : p))
        );
        setNotice(
          `"${product.name}" has linked orders/leads and was deactivated instead of deleted.`
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Products Management
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Create products, adjust inventory stock, and manage visibility.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showCreateForm && !editingId) {
              setShowCreateForm(false);
            } else {
              resetForm();
              setShowCreateForm(true);
            }
          }}
          className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-emerald-900"
        >
          {showCreateForm && !editingId ? "Close Form" : "+ Add Product"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {notice}
        </div>
      )}

      {showCreateForm && (
        <form
          onSubmit={handleSaveProduct}
          className="space-y-4 rounded-2xl border border-stone-200/90 bg-white p-6 shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-stone-900">
              {editingId ? "Edit Product" : "Add New Product"}
            </h2>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowCreateForm(false);
              }}
              className="text-sm font-medium text-stone-600 hover:underline"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-stone-700">
                Product Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!editingId) {
                    setSlug(slugifyName(e.target.value));
                  }
                }}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3 py-2 text-sm focus:border-emerald-700 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700">
                Slug
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3 py-2 text-sm focus:border-emerald-700 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-stone-700">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700">
                Price (INR ₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={priceInRupees}
                onChange={(e) => setPriceInRupees(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700">
                Unit
              </label>
              <input
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="1 kg"
                className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700">
                Stock
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700">
              Description
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-stone-700">
                Image URL (optional)
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or /images/..."
                className="mt-1 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm text-stone-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-emerald-800"
                />
                Active (visible in storefront)
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingForm}
            className="rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 disabled:opacity-60"
          >
            {savingForm
              ? "Saving..."
              : editingId
                ? "Save Changes"
                : "Create Product"}
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
          className="min-w-52 flex-1 rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2 text-sm"
        />

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | "active" | "inactive")
          }
          className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
        >
          <option value="all">All statuses</option>
          <option value="active">Active only</option>
          <option value="inactive">Inactive only</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-stone-200/90 bg-white shadow-2xs">
        <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
          <thead className="bg-stone-50/80 text-xs font-semibold tracking-wider text-stone-600 uppercase">
            <tr>
              <th className="px-4 py-3.5">Product</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Price</th>
              <th className="px-4 py-3.5">Stock</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filteredProducts.map((product) => (
              <tr key={product.id} className="hover:bg-stone-50/50">
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-stone-900">{product.name}</p>
                  <p className="text-xs text-stone-500">
                    {product.slug} · {product.unit}
                  </p>
                </td>
                <td className="px-4 py-3.5 text-stone-700">
                  {product.category.name}
                </td>
                <td className="px-4 py-3.5 font-semibold text-stone-900">
                  {formatPaiseToINR(product.priceInPaise)}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyId === product.id || product.stock <= 0}
                      onClick={() =>
                        handleQuickStockUpdate(product, product.stock - 1)
                      }
                      className="rounded-lg border border-stone-300 px-2 py-0.5 text-xs font-semibold hover:bg-stone-100 disabled:opacity-40"
                    >
                      -
                    </button>
                    <span className="min-w-7 text-center font-semibold">
                      {product.stock}
                    </span>
                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() =>
                        handleQuickStockUpdate(product, product.stock + 1)
                      }
                      className="rounded-lg border border-stone-300 px-2 py-0.5 text-xs font-semibold hover:bg-stone-100 disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      product.isActive
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-stone-200 bg-stone-100 text-stone-600"
                    }`}
                  >
                    {product.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(product)}
                      className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => handleToggleActive(product)}
                      className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100 disabled:opacity-50"
                    >
                      {product.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => handleDeleteOrDeactivate(product)}
                      className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {filteredProducts.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-sm text-zinc-500"
                >
                  No products match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
