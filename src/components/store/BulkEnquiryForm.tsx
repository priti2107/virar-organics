"use client";

import { useRef, useState } from "react";
import type { PublicProduct } from "@/lib/services/products";

interface BulkEnquiryFormProps {
  products: PublicProduct[];
  defaultName?: string;
  defaultEmail?: string;
}

export function BulkEnquiryForm({
  products,
  defaultName = "",
  defaultEmail = "",
}: BulkEnquiryFormProps) {
  const submittingRef = useRef(false);

  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [productName, setProductName] = useState("");
  const [requestedQuantity, setRequestedQuantity] = useState("10");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    leadId: string;
    message: string;
  } | null>(null);

  function handleProductSelectChange(nextId: string) {
    setSelectedProductId(nextId);
    if (nextId) {
      const matched = products.find((p) => p.id === nextId);
      if (matched) {
        setProductName(matched.name);
      }
    } else {
      setProductName("");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    setSuccessInfo(null);

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          productId: selectedProductId || undefined,
          productName: productName.trim(),
          requestedQuantity: Number(requestedQuantity),
          message: message.trim() || undefined,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        message?: string;
        lead?: { id: string };
      };

      if (!response.ok) {
        setError(data.error ?? "Failed to submit enquiry.");
        return;
      }

      setSuccessInfo({
        leadId: data.lead?.id ?? "",
        message:
          data.message ??
          "Thank you! Your bulk enquiry has been submitted successfully.",
      });
      setSelectedProductId("");
      setProductName("");
      setRequestedQuantity("10");
      setMessage("");
    } catch {
      setError("Unable to submit enquiry right now. Please try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <aside className="space-y-5 lg:col-span-5">
        <div className="rounded-2xl border border-emerald-900/10 bg-gradient-to-br from-[#F3F8F1] to-[#EFECE3] p-6">
          <span className="inline-block rounded-full border border-emerald-800/15 bg-white/80 px-3 py-1 text-[11px] font-semibold tracking-wider text-emerald-900 uppercase">
            Wholesale & HoReCa Supply
          </span>
          <h2 className="mt-3 text-lg font-bold text-stone-900">
            How Bulk Ordering Works
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            We partner with organic grocers, restaurants, cafés, wellness
            kitchens, and corporate pantries for consistent farm-direct
            dispatch.
          </p>

          <ul className="mt-5 space-y-3 border-t border-stone-200/70 pt-4 text-sm text-stone-700">
            <li className="flex items-start gap-2.5">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-700" />
              <span>Tiered wholesale pricing for 10+ unit requirements</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-700" />
              <span>Custom sack, tin, or retail-ready packaging options</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-700" />
              <span>Dedicated sales follow-up within 1 business day</span>
            </li>
          </ul>
        </div>
      </aside>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs sm:p-7 lg:col-span-7"
      >
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {successInfo && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            <p className="font-semibold">{successInfo.message}</p>
            {successInfo.leadId && (
              <p className="mt-1 text-xs text-emerald-800">
                Enquiry reference: {successInfo.leadId}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="enquiry-name"
              className="block text-sm font-medium text-stone-700"
            >
              Customer name
            </label>
            <input
              id="enquiry-name"
              name="name"
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name or business contact"
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="enquiry-phone"
              className="block text-sm font-medium text-stone-700"
            >
              Phone number
            </label>
            <input
              id="enquiry-phone"
              name="phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+919820000000"
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="enquiry-email"
            className="block text-sm font-medium text-stone-700"
          >
            Email address
          </label>
          <input
            id="enquiry-email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="enquiry-product-select"
              className="block text-sm font-medium text-stone-700"
            >
              Select a product (optional)
            </label>
            <select
              id="enquiry-product-select"
              value={selectedProductId}
              onChange={(e) => handleProductSelectChange(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            >
              <option value="">Other / Multiple products</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.unit})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="enquiry-quantity"
              className="block text-sm font-medium text-stone-700"
            >
              Required quantity (units)
            </label>
            <input
              id="enquiry-quantity"
              name="requestedQuantity"
              type="number"
              min={1}
              max={1000000}
              required
              value={requestedQuantity}
              onChange={(e) => setRequestedQuantity(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="enquiry-product-name"
            className="block text-sm font-medium text-stone-700"
          >
            Product or products of interest
          </label>
          <input
            id="enquiry-product-name"
            name="productName"
            type="text"
            required
            minLength={2}
            maxLength={200}
            readOnly={Boolean(selectedProductId)}
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="e.g. Organic Indrayani Rice (50 kg) & Groundnut Oil"
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 read-only:bg-stone-100 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          />
        </div>

        <div>
          <label
            htmlFor="enquiry-message"
            className="block text-sm font-medium text-stone-700"
          >
            Additional message (optional)
          </label>
          <textarea
            id="enquiry-message"
            name="message"
            rows={4}
            maxLength={2000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Delivery schedule, packaging preference, or monthly requirement details..."
            className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-emerald-800 px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          {submitting ? "Submitting enquiry..." : "Submit bulk enquiry"}
        </button>
      </form>
    </div>
  );
}
