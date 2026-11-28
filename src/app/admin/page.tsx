import { Role } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { formatPaiseToINR } from "@/lib/currency";
import { getDashboardMetrics } from "@/lib/services/dashboard";

export const metadata: Metadata = {
  title: "Admin Dashboard | Virar Organics",
  description: "Virar Organics operational metrics and management console.",
};

async function DashboardContent() {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    redirect("/login?callbackUrl=/admin");
  }

  if (user.role === Role.SALES_EXECUTIVE) {
    redirect("/admin/leads");
  }

  if (user.role !== Role.ADMIN) {
    redirect("/");
  }

  const metrics = await getDashboardMetrics();

  return (
    <div className="space-y-8">
      <div className="border-b border-zinc-200 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Live store performance, paid monthly revenue, and active CRM leads.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
            Orders Today
          </p>
          <p className="mt-2 text-2xl font-bold text-zinc-900">
            {metrics.ordersToday}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
            Revenue This Month
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-800">
            {formatPaiseToINR(metrics.revenueThisMonthInPaise)}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            Paid / captured non-cancelled orders
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
            New Leads
          </p>
          <p className="mt-2 text-2xl font-bold text-zinc-900">
            {metrics.newLeadsCount}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            Open leads with status NEW
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium tracking-wide text-zinc-500 uppercase">
            Today&apos;s Follow-ups
          </p>
          <p className="mt-2 text-2xl font-bold text-zinc-900">
            {metrics.todaysFollowUpsCount}
          </p>
        </div>
      </div>

      <div>
        <h2 className="text-base font-semibold text-zinc-900">Quick Actions</h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/admin/products"
            className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-emerald-300 hover:bg-emerald-50/30"
          >
            <h3 className="font-semibold text-zinc-900">Manage Products</h3>
            <p className="mt-1 text-sm text-zinc-600">
              Add organic items, adjust stock levels, update prices, or
              activate/deactivate SKUs.
            </p>
          </Link>

          <Link
            href="/admin/orders"
            className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-emerald-300 hover:bg-emerald-50/30"
          >
            <h3 className="font-semibold text-zinc-900">Manage Orders</h3>
            <p className="mt-1 text-sm text-zinc-600">
              Review all customer orders, advance fulfilment statuses, or cancel
              orders with safe stock restoration.
            </p>
          </Link>

          <Link
            href="/admin/leads"
            className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-emerald-300 hover:bg-emerald-50/30"
          >
            <h3 className="font-semibold text-zinc-900">CRM Leads</h3>
            <p className="mt-1 text-sm text-zinc-600">
              Track bulk enquiries, add staff notes, and update lead conversion
              statuses.
            </p>
          </Link>

          <Link
            href="/admin/leads?followUp=today"
            className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-emerald-300 hover:bg-emerald-50/30"
          >
            <h3 className="font-semibold text-zinc-900">
              Today&apos;s Follow-ups
            </h3>
            <p className="mt-1 text-sm text-zinc-600">
              View all bulk enquiry leads scheduled for follow-up today.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-xl bg-zinc-100" />
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
