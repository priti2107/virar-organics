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
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            {currentFollowUp === "today" ? "Today's Follow-ups" : "CRM Leads"}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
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
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              currentFollowUp === "all"
                ? "bg-emerald-700 text-white"
                : "border border-zinc-300 text-zinc-700 hover:bg-zinc-50"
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
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              currentFollowUp === "today"
                ? "bg-emerald-700 text-white"
                : "border border-zinc-300 text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            Today&apos;s Follow-ups
          </Link>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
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
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    selected
                      ? "bg-emerald-700 text-white"
                      : "border border-zinc-300 text-zinc-700 hover:bg-zinc-50"
                  }`}
                >
                  {st}
                </Link>
              );
            }
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
          <thead className="bg-zinc-50 text-xs font-semibold text-zinc-600 uppercase">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Enquiry</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Follow-up</th>
              <th className="px-4 py-3">Notes</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200">
            {leads.map((lead) => (
              <tr key={lead.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-zinc-900">{lead.name}</p>
                  <p className="text-xs text-zinc-500">
                    {lead.email} · {lead.phone}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-zinc-800">
                    {lead.productName}
                  </p>
                  <p className="text-xs text-zinc-500">
                    Qty: {lead.requestedQuantity}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      lead.status === "CONVERTED"
                        ? "bg-emerald-100 text-emerald-900"
                        : lead.status === "LOST"
                          ? "bg-zinc-200 text-zinc-700"
                          : lead.status === "CONTACTED"
                            ? "bg-blue-50 text-blue-800"
                            : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {lead.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-zinc-600">
                  {lead.followUpDate
                    ? new Date(lead.followUpDate).toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })
                    : "Not set"}
                </td>
                <td className="px-4 py-3 text-xs text-zinc-600">
                  {lead.notesCount}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/admin/leads/${lead.id}`}
                    className="rounded-md border border-emerald-700 px-3 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-50"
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
                  className="px-4 py-8 text-center text-sm text-zinc-500"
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
