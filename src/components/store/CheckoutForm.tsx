"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "@/components/store/CartProvider";
import { formatPaiseToINR } from "@/lib/currency";
import type { ValidatedCartSummary } from "@/lib/services/cart";

export interface SavedAddressOption {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
}

interface CheckoutFormProps {
  savedAddresses: SavedAddressOption[];
  customerName: string;
  customerEmail: string;
  razorpayEnabled: boolean;
}

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: {
      key: string;
      amount: number;
      currency: string;
      name: string;
      description: string;
      order_id: string;
      prefill?: { name?: string; email?: string; contact?: string };
      theme?: { color?: string };
      handler: (response: RazorpaySuccessResponse) => void;
      modal?: { ondismiss?: () => void };
    }) => RazorpayInstance;
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") {
    return Promise.resolve(false);
  }
  if (window.Razorpay) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutForm({
  savedAddresses,
  customerName,
  customerEmail,
  razorpayEnabled,
}: CheckoutFormProps) {
  const router = useRouter();
  const { items, isHydrated, clearCart } = useCart();
  const submittingRef = useRef(false);

  const requestKey = useMemo(() => JSON.stringify(items), [items]);
  const [validationState, setValidationState] = useState<{
    key: string;
    summary: ValidatedCartSummary | null;
    error: string | null;
  }>({
    key: "",
    summary: null,
    error: null,
  });

  const defaultAddr =
    savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;

  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    defaultAddr ? defaultAddr.id : "NEW"
  );
  const [fullName, setFullName] = useState(customerName);
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Maharashtra");
  const [postalCode, setPostalCode] = useState("");
  const [saveAddress, setSaveAddress] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "RAZORPAY">("COD");

  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!isHydrated || items.length === 0) {
      return;
    }

    const controller = new AbortController();

    fetch("/api/cart/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = (await res.json()) as ValidatedCartSummary & {
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error ?? "Unable to verify cart.");
        }
        setValidationState({ key: requestKey, summary: data, error: null });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setValidationState({
          key: requestKey,
          summary: null,
          error:
            err instanceof Error ? err.message : "Failed to load cart summary.",
        });
      });

    return () => {
      controller.abort();
    };
  }, [items, isHydrated, requestKey]);

  const isLoading =
    !isHydrated ||
    (items.length > 0 &&
      validationState.summary === null &&
      validationState.key !== requestKey);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-40 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50" />
        <div className="h-40 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-10 text-center">
        <h2 className="text-lg font-semibold text-zinc-900">
          Your cart is empty
        </h2>
        <p className="mt-2 text-sm text-zinc-600">
          Add organic products to your cart before checking out.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
        >
          Browse products
        </Link>
      </div>
    );
  }

  const summary = validationState.summary;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    if (summary?.hasIssues) {
      setSubmitError(
        "Please adjust or remove unavailable items in your cart before placing the order."
      );
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    setStatusMessage(null);

    try {
      const payload =
        selectedAddressId !== "NEW"
          ? {
              items,
              paymentMethod,
              addressId: selectedAddressId,
            }
          : {
              items,
              paymentMethod,
              shippingAddress: {
                fullName: fullName.trim(),
                phone: phone.trim(),
                line1: line1.trim(),
                line2: line2.trim() || undefined,
                city: city.trim(),
                state: stateName.trim(),
                postalCode: postalCode.trim(),
              },
              saveAddress,
            };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        error?: string;
        order?: { id: string; orderNumber: string; shippingName: string; shippingPhone: string };
        razorpay?: {
          keyId: string;
          orderId: string;
          amountInPaise: number;
          currency: string;
        };
      };

      if (!res.ok || !data.order) {
        setSubmitError(data.error ?? "Unable to place order.");
        return;
      }

      if (paymentMethod === "COD") {
        clearCart();
        router.push(`/orders/${data.order.id}?placed=1`);
        router.refresh();
        return;
      }

      if (!data.razorpay) {
        setSubmitError("Missing Razorpay payment session details.");
        return;
      }

      const scriptLoaded = await loadRazorpayCheckoutScript();
      if (!scriptLoaded || !window.Razorpay) {
        setSubmitError(
          "Unable to load Razorpay Checkout script. Your order has been saved as pending."
        );
        clearCart();
        router.push(`/orders/${data.order.id}?placed=1`);
        return;
      }

      const createdOrder = data.order;
      const rzpDetails = data.razorpay;
      setStatusMessage("Opening Razorpay TEST payment window...");

      const rzp = new window.Razorpay({
        key: rzpDetails.keyId,
        amount: rzpDetails.amountInPaise,
        currency: rzpDetails.currency,
        name: "Virar Organics",
        description: `Order ${createdOrder.orderNumber}`,
        order_id: rzpDetails.orderId,
        prefill: {
          name: createdOrder.shippingName,
          email: customerEmail,
          contact: createdOrder.shippingPhone,
        },
        theme: { color: "#047857" },
        handler: async (response) => {
          setStatusMessage("Verifying payment signature...");
          try {
            await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: createdOrder.id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
          } finally {
            clearCart();
            router.push(`/orders/${createdOrder.id}?placed=1`);
            router.refresh();
          }
        },
        modal: {
          ondismiss: () => {
            clearCart();
            router.push(`/orders/${createdOrder.id}?placed=1`);
            router.refresh();
          },
        },
      });

      rzp.on("payment.failed", (failedEvent) => {
        setSubmitError(
          failedEvent.error?.description ??
            "Payment failed. You can review your order status on the order page."
        );
      });

      rzp.open();
    } catch {
      setSubmitError("Network error while placing your order. Please try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-8 lg:grid-cols-12"
    >
      <div className="space-y-6 lg:col-span-8">
        {(submitError || validationState.error) && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {submitError ?? validationState.error}
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            {statusMessage}
          </div>
        )}

        {summary?.hasIssues && (
          <div
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            Some items in your cart exceed current stock or are unavailable.{" "}
            <Link href="/cart" className="font-semibold underline">
              Return to Cart
            </Link>{" "}
            to update your quantities.
          </div>
        )}

        <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-2xs sm:p-7">
          <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-800 text-xs font-bold text-white">
              1
            </span>
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Shipping Address
              </h2>
              <p className="text-xs text-stone-500">
                Choose a saved address or enter a new delivery destination.
              </p>
            </div>
          </div>

          {savedAddresses.length > 0 && (
            <div className="mt-5 space-y-2.5">
              <p className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
                Saved addresses
              </p>
              {savedAddresses.map((addr) => (
                <label
                  key={addr.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition-colors ${
                    selectedAddressId === addr.id
                      ? "border-emerald-700 bg-emerald-50/50 ring-1 ring-emerald-700/20"
                      : "border-stone-200 hover:bg-stone-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="addressSelection"
                    value={addr.id}
                    checked={selectedAddressId === addr.id}
                    onChange={() => setSelectedAddressId(addr.id)}
                    className="mt-1 accent-emerald-800"
                  />
                  <div>
                    <p className="font-semibold text-stone-900">
                      {addr.fullName} · {addr.phone}
                    </p>
                    <p className="mt-0.5 text-stone-600">
                      {addr.line1}
                      {addr.line2 ? `, ${addr.line2}` : ""}, {addr.city},{" "}
                      {addr.state} - {addr.postalCode}
                    </p>
                  </div>
                </label>
              ))}

              <label
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm transition-colors ${
                  selectedAddressId === "NEW"
                    ? "border-emerald-700 bg-emerald-50/50 ring-1 ring-emerald-700/20"
                    : "border-stone-200 hover:bg-stone-50"
                }`}
              >
                <input
                  type="radio"
                  name="addressSelection"
                  value="NEW"
                  checked={selectedAddressId === "NEW"}
                  onChange={() => setSelectedAddressId("NEW")}
                  className="accent-emerald-800"
                />
                <span className="font-semibold text-stone-900">
                  Use a new shipping address
                </span>
              </label>
            </div>
          )}

          {selectedAddressId === "NEW" && (
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="ship-name"
                    className="block text-sm font-medium text-stone-700"
                  >
                    Full name
                  </label>
                  <input
                    id="ship-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ship-phone"
                    className="block text-sm font-medium text-stone-700"
                  >
                    Phone number
                  </label>
                  <input
                    id="ship-phone"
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
                  htmlFor="ship-line1"
                  className="block text-sm font-medium text-stone-700"
                >
                  Address line 1
                </label>
                <input
                  id="ship-line1"
                  type="text"
                  required
                  minLength={5}
                  maxLength={200}
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="House/Flat no., Building, Street"
                  className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                />
              </div>

              <div>
                <label
                  htmlFor="ship-line2"
                  className="block text-sm font-medium text-stone-700"
                >
                  Landmark / Area (optional)
                </label>
                <input
                  id="ship-line2"
                  type="text"
                  maxLength={200}
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="ship-city"
                    className="block text-sm font-medium text-stone-700"
                  >
                    City
                  </label>
                  <input
                    id="ship-city"
                    type="text"
                    required
                    minLength={2}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ship-state"
                    className="block text-sm font-medium text-stone-700"
                  >
                    State
                  </label>
                  <input
                    id="ship-state"
                    type="text"
                    required
                    minLength={2}
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ship-pincode"
                    className="block text-sm font-medium text-stone-700"
                  >
                    Pincode
                  </label>
                  <input
                    id="ship-pincode"
                    type="text"
                    required
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="401303"
                    className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 pt-1 text-sm text-stone-700">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-800"
                />
                Save this shipping address to my account
              </label>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-2xs sm:p-7">
          <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-800 text-xs font-bold text-white">
              2
            </span>
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                Payment Method
              </h2>
              <p className="text-xs text-stone-500">
                Select Cash on Delivery or online payment via Razorpay.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition-colors ${
                paymentMethod === "COD"
                  ? "border-emerald-700 bg-emerald-50/50 ring-1 ring-emerald-700/20"
                  : "border-stone-200 hover:bg-stone-50"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="COD"
                checked={paymentMethod === "COD"}
                onChange={() => setPaymentMethod("COD")}
                className="mt-1 accent-emerald-800"
              />
              <div>
                <p className="font-semibold text-stone-900">
                  Cash on Delivery (COD)
                </p>
                <p className="mt-0.5 text-stone-600">
                  Pay in cash or UPI upon delivery at your doorstep.
                </p>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition-colors ${
                paymentMethod === "RAZORPAY"
                  ? "border-emerald-700 bg-emerald-50/50 ring-1 ring-emerald-700/20"
                  : "border-stone-200 hover:bg-stone-50"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="RAZORPAY"
                checked={paymentMethod === "RAZORPAY"}
                onChange={() => setPaymentMethod("RAZORPAY")}
                className="mt-1 accent-emerald-800"
              />
              <div>
                <p className="font-semibold text-stone-900">
                  Razorpay Online Payment (Test Mode)
                </p>
                <p className="mt-0.5 text-stone-600">
                  Pay online via UPI, Card, or Netbanking in Razorpay TEST mode.
                </p>
                {!razorpayEnabled && (
                  <p className="mt-1 text-xs text-amber-700">
                    Note: Razorpay TEST keys are not configured in the server
                    environment yet.
                  </p>
                )}
              </div>
            </label>
          </div>
        </div>
      </div>

      <aside className="h-fit rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs lg:col-span-4 lg:sticky lg:top-24">
        <h2 className="text-lg font-bold text-stone-900">Order Summary</h2>

        <ul className="mt-4 divide-y divide-stone-100 border-b border-stone-100">
          {(summary?.lines ?? []).map((line) => (
            <li
              key={line.productId}
              className="flex items-start justify-between gap-3 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-stone-900">
                  {line.product?.name ?? "Unavailable"}
                </p>
                <p className="text-xs text-stone-500">
                  Qty: {line.requestedQuantity}
                  {line.product
                    ? ` × ${formatPaiseToINR(line.product.priceInPaise)}`
                    : ""}
                </p>
                {line.message && (
                  <p className="text-xs font-medium text-red-600">
                    {line.message}
                  </p>
                )}
              </div>
              <span className="font-semibold text-stone-900">
                {formatPaiseToINR(line.lineTotalInPaise)}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-base font-semibold text-stone-900">
            Total Payable
          </span>
          <span className="text-2xl font-bold tracking-tight text-stone-900">
            {formatPaiseToINR(summary?.subtotalInPaise ?? 0)}
          </span>
        </div>

        <button
          type="submit"
          disabled={submitting || Boolean(summary?.hasIssues)}
          className="mt-5 w-full rounded-xl bg-emerald-800 px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          {submitting
            ? "Processing..."
            : paymentMethod === "RAZORPAY"
              ? "Pay Online with Razorpay"
              : "Place Order (Cash on Delivery)"}
        </button>

        <Link
          href="/cart"
          className="mt-3 block text-center text-xs font-semibold text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          ← Back to Cart
        </Link>
      </aside>
    </form>
  );
}
