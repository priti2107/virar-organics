import Link from "next/link";

export default function LeadNotFoundPage() {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
      <h1 className="text-xl font-bold text-zinc-900">Lead not found</h1>
      <p className="mt-2 text-sm text-zinc-600">
        The requested lead could not be found.
      </p>
      <Link
        href="/admin/leads"
        className="mt-5 inline-block rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
      >
        Back to Leads
      </Link>
    </div>
  );
}
