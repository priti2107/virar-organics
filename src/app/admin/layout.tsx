import { Role } from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { auth } from "@/lib/auth";

async function AdminShell({ children }: { children: ReactNode }) {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    redirect("/login?callbackUrl=/admin");
  }

  if (user.role === Role.CUSTOMER) {
    redirect("/");
  }

  const isAdmin = user.role === Role.ADMIN;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row">
      <aside className="w-full shrink-0 lg:w-56">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
            {isAdmin ? "Admin Console" : "Sales CRM"}
          </p>
          <nav aria-label="Admin navigation" className="mt-3 flex flex-col gap-1 text-sm">
            {isAdmin && (
              <>
                <Link
                  href="/admin"
                  className="rounded-md px-3 py-2 font-medium text-zinc-700 hover:bg-white hover:text-emerald-800"
                >
                  Dashboard
                </Link>
                <Link
                  href="/admin/products"
                  className="rounded-md px-3 py-2 font-medium text-zinc-700 hover:bg-white hover:text-emerald-800"
                >
                  Products
                </Link>
                <Link
                  href="/admin/orders"
                  className="rounded-md px-3 py-2 font-medium text-zinc-700 hover:bg-white hover:text-emerald-800"
                >
                  Orders
                </Link>
              </>
            )}
            <Link
              href="/admin/leads"
              className="rounded-md px-3 py-2 font-medium text-zinc-700 hover:bg-white hover:text-emerald-800"
            >
              Leads
            </Link>
            <Link
              href="/admin/leads?followUp=today"
              className="rounded-md px-3 py-2 font-medium text-zinc-700 hover:bg-white hover:text-emerald-800"
            >
              Today&apos;s Follow-ups
            </Link>
          </nav>
        </div>
      </aside>

      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="h-64 animate-pulse rounded-xl bg-zinc-100" />
        </div>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
