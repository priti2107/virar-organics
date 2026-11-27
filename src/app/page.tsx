export default function HomePage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="max-w-2xl space-y-6">
        <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium tracking-wide text-emerald-800 uppercase">
          Virar Organics
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Clean, honest organic food from farm to kitchen.
        </h1>
        <p className="text-base leading-7 text-zinc-600">
          Welcome to Virar Organics. Our online storefront, customer order
          portal, and bulk order enquiry system are being built step by step.
        </p>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 text-sm text-emerald-900">
          Application foundation verified: Next.js App Router, TypeScript, and
          Tailwind CSS are configured and running.
        </div>
      </div>
    </section>
  );
}
