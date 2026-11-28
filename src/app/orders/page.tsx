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
      {orders.map((order) => (
        <article
          key={order.id}
          className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/orders/${order.id}`}
                className="text-base font-semibold text-zinc-900 hover:text-emerald-700 hover:underline"
              >
                {order.orderNumber}
              </Link>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                {order.status}
              </span>
              <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700">
                {order.paymentMethod} · {order.payment?.status ?? "PENDING"}
              </span>
            </div>
            <p className="text-xs text-zinc-500">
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
            <span className="text-base font-bold text-zinc-900">
              {formatPaiseToINR(order.totalAmountInPaise)}
            </span>
            <Link
              href={`/orders/${order.id}`}
              className="rounded-md border border-emerald-700 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-50"
            >
              View order
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function MyOrdersPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 space-y-1 border-b border-zinc-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
          My Orders
        </h1>
        <p className="text-sm text-zinc-600">
          View your order history, delivery details, and payment status.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-24 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50" />
            <div className="h-24 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50" />
          </div>
        }
      >
        <OrdersListContent />
      </Suspense>
    </section>
  );
}
