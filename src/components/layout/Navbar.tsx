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
      <div className="flex items-center gap-2.5">
        <Link
          href="/login"
          className="rounded-full px-3.5 py-1.5 font-medium text-stone-700 transition-colors hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          Login
        </Link>
        <Link
          href="/register"
          className="rounded-full bg-emerald-800 px-4 py-1.5 font-medium text-white shadow-2xs transition-colors hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          Register
        </Link>
      </div>
    );
  }

  const roleBadgeLabel =
    user.role === Role.ADMIN
      ? "Admin"
      : user.role === Role.SALES_EXECUTIVE
        ? "Sales"
        : "Customer";

  return (
    <div className="flex flex-wrap items-center gap-3">
      {user.role === Role.ADMIN && (
        <Link
          href="/admin"
          className="rounded-full bg-emerald-50 px-3 py-1.5 font-medium text-emerald-900 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          Admin
        </Link>
      )}
      {user.role === Role.SALES_EXECUTIVE && (
        <Link
          href="/admin/leads"
          className="rounded-full bg-emerald-50 px-3 py-1.5 font-medium text-emerald-900 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          CRM Leads
        </Link>
      )}
      {(user.role === Role.CUSTOMER || user.role === Role.ADMIN) && (
        <Link
          href="/orders"
          className="rounded-full px-3 py-1.5 font-medium text-stone-700 transition-colors hover:bg-stone-100 hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          My Orders
        </Link>
      )}
      <div className="hidden items-center gap-2 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 md:flex">
        <span className="max-w-32 truncate text-xs font-medium text-stone-800">
          {user.name}
        </span>
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
          {roleBadgeLabel}
        </span>
      </div>
      <LogoutButton />
    </div>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800 text-white shadow-2xs">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 21c4.97 0 9-4.03 9-9 0-4.5-3.5-8.5-9-9-5.5.5-9 4.5-9 9 0 4.97 4.03 9 9 9Z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 3v18M12 12c2.5-2.5 5-3 7-3M12 15c-2.5-2.5-5-3-7-3"
              />
            </svg>
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-base font-bold tracking-tight text-stone-900 sm:text-lg">
              Virar Organics
            </span>
            <span className="hidden text-[11px] font-medium tracking-wide text-emerald-700 sm:block">
              Pure Farm Staples
            </span>
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="flex flex-wrap items-center gap-2 text-sm text-stone-700 sm:gap-3"
        >
          <Link
            href="/"
            className="rounded-full px-3 py-1.5 font-medium text-stone-700 transition-colors hover:bg-stone-100 hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            Store
          </Link>

          <Link
            href="/bulk-enquiry"
            className="rounded-full px-3 py-1.5 font-medium text-stone-700 transition-colors hover:bg-stone-100 hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            Bulk Enquiry
          </Link>

          <CartBadgeLink />

          <Suspense
            fallback={
              <div className="h-8 w-28 animate-pulse rounded-full bg-stone-100" />
            }
          >
            <NavbarAuthActions />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
