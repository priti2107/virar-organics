"use client";

import type { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import Link from "next/link";
import { useState } from "react";
import { formatPaiseToINR } from "@/lib/currency";

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  totalAmountInPaise: number;
  createdAt: string;
  itemCount: number;
  customerName: string;
  customerEmail: string;
  paymentStatus: PaymentStatus;
}

const NEXT_STATUS_OPTIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["PAID", "SHIPPED", "CANCELLED"],
  PAID: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export function AdminOrdersManager({
  initialOrders,
}: {
  initialOrders: AdminOrderRow[];
}) {
  const [orders, setOrders] = useState<AdminOrderRow[]>(initialOrders);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [releasingExpired, setReleasingExpired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleReleaseExpired() {
    setError(null);
    setNotice(null);
    setReleasingExpired(true);

    try {
      const res = await fetch("/api/admin/orders/release-expired", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expiryMinutes: 30 }),
      });
      const data = (await res.json()) as {
        error?: string;
        releasedCount?: number;
        releasedOrderIds?: string[];
      };

      if (!res.ok) {
        setError(data.error ?? "Failed to release expired orders.");
        return;
      }

      const releasedSet = new Set(data.releasedOrderIds ?? []);
      if (releasedSet.size > 0) {
        setOrders((prev) =>
          prev.map((row) =>
            releasedSet.has(row.id)
              ? { ...row, status: "CANCELLED", paymentStatus: "FAILED" }
              : row
          )
        );
      }

      setNotice(
        data.releasedCount && data.releasedCount > 0
          ? `Released ${data.releasedCount} expired unpaid Razorpay order(s) and restored stock.`
          : "No expired unpaid Razorpay orders (>30 min) found."
      );
    } catch {
      setError("Network error while releasing expired orders.");
    } finally {
      setReleasingExpired(false);
    }
  }

  async function handleStatusChange(order: AdminOrderRow, nextStatus: OrderStatus) {
    setError(null);
    setNotice(null);
    setBusyId(order.id);

    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = (await res.json()) as {
        error?: string;
        stockRestored?: boolean;
        order?: {
          status: OrderStatus;
          payment: { status: PaymentStatus } | null;
        };
      };

      if (!res.ok || !data.order) {
        setError(data.error ?? "Failed to update order status.");
        return;
      }

      setOrders((prev) =>
        prev.map((row) =>
          row.id === order.id
            ? {
                ...row,
                status: data.order!.status,
                paymentStatus: data.order!.payment?.status ?? row.paymentStatus,
              }
            : row
        )
      );

      setNotice(
        data.stockRestored
          ? `Order ${order.orderNumber} cancelled and reserved stock restored.`
          : `Order ${order.orderNumber} updated to ${data.order.status}.`
      );
    } catch {
      setError("Network error while updating order.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Orders Management
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Review customer orders, advance fulfilment status, or cancel orders
            with atomic stock restoration.
          </p>
        </div>

        <button
          type="button"
          disabled={releasingExpired}
          onClick={handleReleaseExpired}
          className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50"
        >
          {releasingExpired
            ? "Releasing..."
            : "Release Expired Unpaid Orders (>30m)"}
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

      <div className="overflow-x-auto rounded-2xl border border-stone-200/90 bg-white shadow-2xs">
        <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
          <thead className="bg-stone-50/80 text-xs font-semibold tracking-wider text-stone-600 uppercase">
            <tr>
              <th className="px-4 py-3.5">Order</th>
              <th className="px-4 py-3.5">Customer</th>
              <th className="px-4 py-3.5">Date</th>
              <th className="px-4 py-3.5">Amount</th>
              <th className="px-4 py-3.5">Payment</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {orders.map((order) => {
              const allowedNext = NEXT_STATUS_OPTIONS[order.status];
              return (
                <tr key={order.id} className="hover:bg-stone-50/50">
                  <td className="px-4 py-3.5">
                    <Link
                      href={`/orders/${order.id}`}
                      className="font-semibold text-emerald-800 hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                    <p className="text-xs text-stone-500">
                      {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-stone-900">
                      {order.customerName}
                    </p>
                    <p className="text-xs text-stone-500">{order.customerEmail}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-stone-600">
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-stone-900">
                    {formatPaiseToINR(order.totalAmountInPaise)}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-stone-700">
                    <span className="font-semibold">{order.paymentMethod}</span> ·{" "}
                    {order.paymentStatus}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        order.status === "CANCELLED"
                          ? "border-red-200 bg-red-50 text-red-700"
                          : order.status === "DELIVERED" || order.status === "PAID"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {allowedNext.length === 0 ? (
                      <span className="text-xs text-stone-400">Terminal</span>
                    ) : (
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {allowedNext.map((nextStatus) => (
                          <button
                            key={nextStatus}
                            type="button"
                            disabled={busyId === order.id}
                            onClick={() => handleStatusChange(order, nextStatus)}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50 ${
                              nextStatus === "CANCELLED"
                                ? "border-red-200 text-red-700 hover:bg-red-50"
                                : "border-stone-300 text-stone-700 hover:bg-stone-100"
                            }`}
                          >
                            {nextStatus === "CANCELLED" ? "Cancel" : nextStatus}
                          </button>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}

            {orders.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-sm text-zinc-500"
                >
                  No orders found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
