import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 text-sm text-stone-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="font-semibold text-stone-900">Virar Organics</p>
          <p className="text-xs text-stone-500">
            Certified organic grains, wood-pressed oils, spices, and natural
            sweeteners.
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-5 text-xs font-medium text-stone-600">
          <Link href="/" className="hover:text-emerald-800 hover:underline">
            Store
          </Link>
          <Link href="/cart" className="hover:text-emerald-800 hover:underline">
            Cart
          </Link>
          <Link href="/bulk-enquiry" className="hover:text-emerald-800 hover:underline">
            Bulk Enquiry
          </Link>
          <Link href="/orders" className="hover:text-emerald-800 hover:underline">
            My Orders
          </Link>
        </nav>
      </div>
    </footer>
  );
}
