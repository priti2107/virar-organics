import { Role } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { formatPaiseToINR } from "@/lib/currency";
import { getOrdersForUser } from "@/lib/services/orders";

export const metadata: Metadata = {
  title: "My Orders | Virar Organics",
  description: "Track your Virar Organics orders.",
};

async function OrdersListContent() {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    redirect("/login?callbackUrl=/orders");
  }

  if (user.role === Role.SALES_EXECUTIVE) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Access denied: Sales executives cannot view customer orders.
      </div>
    );
  }

  const orders = await getOrdersForUser(user.id);

  if (orders.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-10 text-center">
        <h2 className="text-lg font-semibold text-zinc-900">No orders yet</h2>
        <p className="mt-2 text-sm text-zinc-600">
          Once you place an order, you can track its status and details here.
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

  return (
    <div className="space-y-4">
      {orders.map((order) => {
        const paymentStatus = order.payment?.status ?? "PENDING";
        const orderBadgeClass =
          order.status === "PAID" || order.status === "DELIVERED"
            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
            : order.status === "CANCELLED"
              ? "border-red-200 bg-red-50 text-red-700"
              : order.status === "SHIPPED"
                ? "border-sky-200 bg-sky-50 text-sky-800"
                : "border-amber-200 bg-amber-50 text-amber-800";
        const paymentBadgeClass =
          paymentStatus === "CAPTURED"
            ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
            : paymentStatus === "FAILED"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-stone-200 bg-stone-100 text-stone-700";

        return (
          <article
            key={order.id}
            className="flex flex-col gap-4 rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs transition-shadow hover:shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/orders/${order.id}`}
                  className="text-base font-bold text-stone-900 transition-colors hover:text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                >
                  {order.orderNumber}
                </Link>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${orderBadgeClass}`}
                >
                  {order.status}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${paymentBadgeClass}`}
                >
                  {order.paymentMethod} · {paymentStatus}
                </span>
              </div>
              <p className="text-xs text-stone-500">
                Order ID: {order.id} · Placed on{" "}
                {order.createdAt.toLocaleDateString("en-IN", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}{" "}
                · {order._count.items}{" "}
                {order._count.items === 1 ? "item" : "items"}
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <span className="text-lg font-bold tracking-tight text-stone-900">
                {formatPaiseToINR(order.totalAmountInPaise)}
              </span>
              <Link
                href={`/orders/${order.id}`}
                className="rounded-xl border border-emerald-800/30 bg-emerald-50/70 px-3.5 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                View Order
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default function MyOrdersPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 space-y-1.5 border-b border-stone-200 pb-5">
        <span className="inline-block text-xs font-semibold tracking-wider text-emerald-800 uppercase">
          Order History
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
          My Orders
        </h1>
        <p className="text-sm text-stone-600">
          View your order history, delivery details, and payment status.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-24 animate-pulse rounded-2xl border border-stone-200 bg-white/80" />
            <div className="h-24 animate-pulse rounded-2xl border border-stone-200 bg-white/80" />
          </div>
        }
      >
        <OrdersListContent />
      </Suspense>
    </section>
  );
}
