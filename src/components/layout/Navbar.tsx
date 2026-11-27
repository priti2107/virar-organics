import Link from "next/link";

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

        <nav aria-label="Primary" className="flex items-center gap-6 text-sm text-zinc-600">
          <Link href="/" className="font-medium text-emerald-800 hover:text-emerald-600">
            Home
          </Link>
        </nav>
      </div>
    </header>
  );
}
