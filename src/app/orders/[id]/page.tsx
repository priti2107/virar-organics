import { Role } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { formatPaiseToINR } from "@/lib/currency";
import { ForbiddenError, requireOwnership } from "@/lib/rbac";
import { getOrderById } from "@/lib/services/orders";

export const metadata: Metadata = {
  title: "Order Details | Virar Organics",
  description: "View order items, shipping snapshot, and payment status.",
};

async function OrderDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string | string[] }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const justPlaced = query.placed === "1";

  const session = await auth();
  const user = session?.user;

  if (!user?.id || !user.email || !user.role) {
    redirect(`/login?callbackUrl=/orders/${id}`);
  }

  if (user.role === Role.SALES_EXECUTIVE) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Access denied: Sales executives do not have permission to view orders.
      </div>
    );
  }

  const order = await getOrderById(id);
  if (!order) {
    notFound();
  }

  try {
    requireOwnership(
      {
        id: user.id,
        email: user.email,
        name: user.name ?? "",
        role: user.role,
      },
      order.userId,
      { allowAdmin: true }
    );
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          Access denied: You do not have permission to view this order.
        </div>
      );
    }
    throw err;
  }

  return (
    <div className="space-y-6">
      {justPlaced && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          <p className="font-semibold">
            {order.status === "PAID"
              ? "Payment confirmed! Your order is paid and being prepared."
              : order.paymentMethod === "RAZORPAY"
                ? "Order created. Awaiting final Razorpay confirmation."
                : "Order confirmed! Thank you for shopping with Virar Organics."}
          </p>
          <p className="mt-1 text-xs text-emerald-800">
            {order.paymentMethod === "RAZORPAY" && order.status !== "PAID"
              ? `Reference ${order.orderNumber}. Your order status will update to PAID automatically once Razorpay confirms the webhook.`
              : `Reference ${order.orderNumber} (${order.paymentMethod}).`}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-6">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
            Order Number
          </p>
          <h1 className="text-2xl font-bold text-zinc-900">
            {order.orderNumber}
          </h1>
          <p className="text-xs text-zinc-500">
            Order ID: {order.id} · Placed on{" "}
            {order.createdAt.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            Status: {order.status}
          </span>
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700">
            Payment: {order.paymentMethod} ({order.payment?.status ?? "PENDING"})
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-6 md:col-span-2">
          <h2 className="text-base font-semibold text-zinc-900">Order Items</h2>
          <div className="mt-4 divide-y divide-zinc-200">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium text-zinc-900">
                    {item.productNameSnapshot}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {formatPaiseToINR(item.unitPriceInPaise)} × {item.quantity}
                  </p>
                </div>
                <span className="font-semibold text-zinc-900">
                  {formatPaiseToINR(item.lineTotalInPaise)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-zinc-200 pt-4">
            <span className="text-base font-semibold text-zinc-900">Total</span>
            <span className="text-lg font-bold text-zinc-900">
              {formatPaiseToINR(order.totalAmountInPaise)}
            </span>
          </div>
        </div>

        <div className="h-fit rounded-xl border border-zinc-200 bg-zinc-50 p-6">
          <h2 className="text-base font-semibold text-zinc-900">
            Shipping Address
          </h2>
          <div className="mt-3 space-y-1 text-sm text-zinc-700">
            <p className="font-medium text-zinc-900">{order.shippingName}</p>
            <p>{order.shippingLine1}</p>
            {order.shippingLine2 ? <p>{order.shippingLine2}</p> : null}
            <p>
              {order.shippingCity}, {order.shippingState} -{" "}
              {order.shippingPostalCode}
            </p>
            <p className="pt-1 text-xs text-zinc-600">
              Phone: {order.shippingPhone}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/orders"
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          ← Back to My Orders
        </Link>
        <Link
          href="/"
          className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

export default function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string | string[] }>;
}) {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="h-80 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50" />
        }
      >
        <OrderDetailContent params={params} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
