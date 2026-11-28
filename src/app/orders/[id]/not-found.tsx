import Link from "next/link";

export default function OrderNotFoundPage() {
  return (
    <section className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <span className="inline-block rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700">
        404
      </span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-zinc-900">
        Order not found
      </h1>
      <p className="mt-2 text-sm text-zinc-600">
        The order you requested could not be found.
      </p>
      <Link
        href="/orders"
        className="mt-6 inline-block rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
      >
        View my orders
      </Link>
    </section>
  );
}
