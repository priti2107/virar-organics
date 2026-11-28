"use client";

import type { LeadStatus } from "@prisma/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export interface LeadRow {
  id: string;
  name: string;
  phone: string;
  email: string;
  productName: string;
  requestedQuantity: number;
  status: LeadStatus;
  followUpDate: string | null;
  createdAt: string;
  notesCount: number;
}

interface AdminLeadsManagerProps {
  leads: LeadRow[];
  currentQuery?: string;
  currentStatus?: LeadStatus;
  currentFollowUp?: "all" | "today";
}

function buildLeadsUrl(params: {
  q?: string;
  status?: string;
  followUp?: string;
}): string {
  const sp = new URLSearchParams();
  if (params.q && params.q.trim().length > 0) {
    sp.set("q", params.q.trim());
  }
  if (params.status) {
    sp.set("status", params.status);
  }
  if (params.followUp === "today") {
    sp.set("followUp", "today");
  }
  const qs = sp.toString();
  return qs ? `/admin/leads?${qs}` : "/admin/leads";
}

export function AdminLeadsManager({
  leads,
  currentQuery = "",
  currentStatus,
  currentFollowUp = "all",
}: AdminLeadsManagerProps) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(currentQuery);

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(
      buildLeadsUrl({
        q: searchInput,
        status: currentStatus,
        followUp: currentFollowUp,
      })
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            {currentFollowUp === "today" ? "Today's Follow-ups" : "CRM Leads"}
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Manage bulk order enquiries, update conversion statuses, and log
            follow-up notes.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            href={buildLeadsUrl({
              q: currentQuery,
              status: currentStatus,
              followUp: "all",
            })}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              currentFollowUp === "all"
                ? "bg-emerald-800 text-white"
                : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
            }`}
          >
            All Leads
          </Link>
          <Link
            href={buildLeadsUrl({
              q: currentQuery,
              status: currentStatus,
              followUp: "today",
            })}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              currentFollowUp === "today"
                ? "bg-emerald-800 text-white"
                : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
            }`}
          >
            Today&apos;s Follow-ups
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-stone-200/90 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="flex-1 rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2 text-sm text-stone-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "NEW", "CONTACTED", "CONVERTED", "LOST"] as const).map(
            (st) => {
              const selected =
                st === "ALL" ? !currentStatus : currentStatus === st;
              return (
                <Link
                  key={st}
                  href={buildLeadsUrl({
                    q: currentQuery,
                    status: st === "ALL" ? undefined : st,
                    followUp: currentFollowUp,
                  })}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    selected
                      ? "bg-emerald-800 text-white"
                      : "border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  {st}
                </Link>
              );
            }
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-stone-200/90 bg-white shadow-2xs">
        <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
          <thead className="bg-stone-50/80 text-xs font-semibold tracking-wider text-stone-600 uppercase">
            <tr>
              <th className="px-4 py-3.5">Customer</th>
              <th className="px-4 py-3.5">Enquiry</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">Follow-up</th>
              <th className="px-4 py-3.5">Notes</th>
              <th className="px-4 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {leads.map((lead) => (
              <tr key={lead.id} className="hover:bg-stone-50/50">
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-stone-900">{lead.name}</p>
                  <p className="text-xs text-stone-500">
                    {lead.email} · {lead.phone}
                  </p>
                </td>
                <td className="px-4 py-3.5">
                  <p className="font-medium text-stone-800">
                    {lead.productName}
                  </p>
                  <p className="text-xs text-stone-500">
                    Qty: {lead.requestedQuantity}
                  </p>
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      lead.status === "CONVERTED"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : lead.status === "LOST"
                          ? "border-stone-200 bg-stone-100 text-stone-700"
                          : lead.status === "CONTACTED"
                            ? "border-sky-200 bg-sky-50 text-sky-800"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    {lead.status}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-xs text-stone-600">
                  {lead.followUpDate
                    ? new Date(lead.followUpDate).toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })
                    : "Not set"}
                </td>
                <td className="px-4 py-3.5 text-xs font-medium text-stone-600">
                  {lead.notesCount}
                </td>
                <td className="px-4 py-3.5 text-right">
                  <Link
                    href={`/admin/leads/${lead.id}`}
                    className="rounded-lg border border-emerald-800/30 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100"
                  >
                    View / Update
                  </Link>
                </td>
              </tr>
            ))}

            {leads.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-sm text-stone-500"
                >
                  No leads match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
