import { Role } from "@prisma/client";
import Link from "next/link";
import { Suspense } from "react";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { CartBadgeLink } from "@/components/store/CartBadgeLink";
import { auth } from "@/lib/auth";

async function NavbarAuthActions() {
  const session = await auth();
  const user = session?.user;

  if (!user) {
    return (
      <div className="flex items-center gap-3">
        <Link
          href="/login"
          className="rounded-md px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-100"
        >
          Login
        </Link>
        <Link
          href="/register"
          className="rounded-md bg-emerald-700 px-3 py-1.5 font-medium text-white hover:bg-emerald-800"
        >
          Register
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {user.role === Role.ADMIN && (
        <Link
          href="/admin"
          className="font-medium text-emerald-800 hover:text-emerald-600"
        >
          Admin
        </Link>
      )}
      {user.role === Role.SALES_EXECUTIVE && (
        <Link
          href="/admin/leads"
          className="font-medium text-emerald-800 hover:text-emerald-600"
        >
          CRM Leads
        </Link>
      )}
      {(user.role === Role.CUSTOMER || user.role === Role.ADMIN) && (
        <Link
          href="/orders"
          className="font-medium text-zinc-700 hover:text-emerald-700"
        >
          My Orders
        </Link>
      )}
      <div className="hidden items-center gap-2 sm:flex">
        <span className="text-sm font-medium text-zinc-800">{user.name}</span>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
          {user.role}
        </span>
      </div>
      <LogoutButton />
    </div>
  );
}

export function Navbar() {
  return (
    <header className="border-b border-emerald-100 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-semibold tracking-tight text-emerald-900"
        >
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" />
          Virar Organics
        </Link>

        <nav
          aria-label="Primary"
          className="flex flex-wrap items-center gap-4 text-sm text-zinc-600"
        >
          <Link
            href="/"
            className="font-medium text-emerald-800 hover:text-emerald-600"
          >
            Store
          </Link>

          <Link
            href="/bulk-enquiry"
            className="font-medium text-zinc-700 hover:text-emerald-700"
          >
            Bulk Enquiry
          </Link>

          <CartBadgeLink />

          <Suspense
            fallback={
              <div className="h-8 w-28 animate-pulse rounded-md bg-zinc-100" />
            }
          >
            <NavbarAuthActions />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
