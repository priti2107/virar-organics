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
      <div className="border-b border-stone-200 pb-5">
        <span className="inline-block text-xs font-semibold tracking-wider text-emerald-800 uppercase">
          Operations Overview
        </span>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-stone-900">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Live store performance, paid monthly revenue, and active CRM leads.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs">
          <p className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
            Orders Today
          </p>
          <p className="mt-2.5 text-3xl font-bold tracking-tight text-stone-900">
            {metrics.ordersToday}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-900/10 bg-gradient-to-br from-emerald-50/70 to-white p-5 shadow-2xs">
          <p className="text-xs font-semibold tracking-wider text-emerald-900/80 uppercase">
            Revenue This Month
          </p>
          <p className="mt-2.5 text-3xl font-bold tracking-tight text-emerald-900">
            {formatPaiseToINR(metrics.revenueThisMonthInPaise)}
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            Paid / captured non-cancelled orders
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs">
          <p className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
            New Leads
          </p>
          <p className="mt-2.5 text-3xl font-bold tracking-tight text-stone-900">
            {metrics.newLeadsCount}
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            Open leads with status NEW
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs">
          <p className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
            Today&apos;s Follow-ups
          </p>
          <p className="mt-2.5 text-3xl font-bold tracking-tight text-stone-900">
            {metrics.todaysFollowUpsCount}
          </p>
        </div>
      </div>

      <div>
        <h2 className="text-base font-bold text-stone-900">Quick Actions</h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/admin/products"
            className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs transition-all hover:border-emerald-700/40 hover:bg-emerald-50/30 hover:shadow-xs"
          >
            <h3 className="font-semibold text-stone-900">Manage Products</h3>
            <p className="mt-1 text-sm text-stone-600">
              Add organic items, adjust stock levels, update prices, or
              activate/deactivate SKUs.
            </p>
          </Link>

          <Link
            href="/admin/orders"
            className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs transition-all hover:border-emerald-700/40 hover:bg-emerald-50/30 hover:shadow-xs"
          >
            <h3 className="font-semibold text-stone-900">Manage Orders</h3>
            <p className="mt-1 text-sm text-stone-600">
              Review all customer orders, advance fulfilment statuses, or cancel
              orders with safe stock restoration.
            </p>
          </Link>

          <Link
            href="/admin/leads"
            className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs transition-all hover:border-emerald-700/40 hover:bg-emerald-50/30 hover:shadow-xs"
          >
            <h3 className="font-semibold text-stone-900">CRM Leads</h3>
            <p className="mt-1 text-sm text-stone-600">
              Track bulk enquiries, add staff notes, and update lead conversion
              statuses.
            </p>
          </Link>

          <Link
            href="/admin/leads?followUp=today"
            className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs transition-all hover:border-emerald-700/40 hover:bg-emerald-50/30 hover:shadow-xs"
          >
            <h3 className="font-semibold text-stone-900">
              Today&apos;s Follow-ups
            </h3>
            <p className="mt-1 text-sm text-stone-600">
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
