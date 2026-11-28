"use client";

import type { LeadStatus, Role } from "@prisma/client";
import Link from "next/link";
import { useState } from "react";

export interface LeadNoteItem {
  id: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    role: Role;
  };
}

export interface LeadDetailData {
  id: string;
  name: string;
  phone: string;
  email: string;
  productName: string;
  requestedQuantity: number;
  message: string | null;
  status: LeadStatus;
  followUpDate: string | null;
  createdAt: string;
  notes: LeadNoteItem[];
}

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export function LeadDetailManager({
  initialLead,
}: {
  initialLead: LeadDetailData;
}) {
  const [lead, setLead] = useState<LeadDetailData>(initialLead);
  const [status, setStatus] = useState<LeadStatus>(initialLead.status);
  const [followUpDate, setFollowUpDate] = useState(
    toDateInputValue(initialLead.followUpDate)
  );
  const [noteContent, setNoteContent] = useState("");

  const [savingLead, setSavingLead] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleUpdateLead(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSavingLead(true);

    try {
      const res = await fetch(`/api/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          followUpDate: followUpDate ? `${followUpDate}T12:00:00.000Z` : null,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        lead?: LeadDetailData;
      };
      if (!res.ok || !data.lead) {
        setError(data.error ?? "Failed to update lead.");
        return;
      }
      setLead(data.lead);
      setNotice("Lead status and follow-up date updated.");
    } catch {
      setError("Network error while updating lead.");
    } finally {
      setSavingLead(false);
    }
  }

  async function handleAddNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!noteContent.trim()) return;
    setError(null);
    setNotice(null);
    setSavingNote(true);

    try {
      const res = await fetch(`/api/leads/${lead.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: noteContent.trim() }),
      });
      const data = (await res.json()) as {
        error?: string;
        note?: LeadNoteItem;
      };
      if (!res.ok || !data.note) {
        setError(data.error ?? "Failed to add note.");
        return;
      }

      setLead((prev) => ({
        ...prev,
        notes: [data.note!, ...prev.notes],
      }));
      setNoteContent("");
      setNotice("Note added.");
    } catch {
      setError("Network error while adding note.");
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
            Lead #{lead.id}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-stone-900">
            {lead.name}
          </h1>
          <p className="mt-1 text-xs text-stone-500">
            Submitted on {new Date(lead.createdAt).toLocaleString("en-IN")}
          </p>
        </div>

        <Link
          href="/admin/leads"
          className="rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50"
        >
          ← Back to Leads
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-2xs">
            <h2 className="text-base font-bold text-stone-900">
              Enquiry Details
            </h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold text-stone-500 uppercase">
                  Email
                </dt>
                <dd className="mt-1 text-stone-900">{lead.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-stone-500 uppercase">
                  Phone
                </dt>
                <dd className="mt-1 text-stone-900">{lead.phone}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-stone-500 uppercase">
                  Product of Interest
                </dt>
                <dd className="mt-1 font-semibold text-stone-900">
                  {lead.productName}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-stone-500 uppercase">
                  Requested Quantity
                </dt>
                <dd className="mt-1 text-stone-900">
                  {lead.requestedQuantity} units
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-stone-500 uppercase">
                  Message
                </dt>
                <dd className="mt-1 whitespace-pre-line text-stone-700">
                  {lead.message || "No additional message provided."}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-2xs">
            <h2 className="text-base font-bold text-stone-900">
              Notes &amp; Activity ({lead.notes.length})
            </h2>

            <form onSubmit={handleAddNote} className="mt-4 space-y-3">
              <textarea
                rows={3}
                required
                maxLength={2000}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Add a call summary, pricing quote, or follow-up note..."
                className="w-full rounded-xl border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              />
              <button
                type="submit"
                disabled={savingNote}
                className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 disabled:opacity-60"
              >
                {savingNote ? "Adding note..." : "Add Note"}
              </button>
            </form>

            <div className="mt-6 divide-y divide-stone-100">
              {lead.notes.map((note) => (
                <div key={note.id} className="py-3.5 text-sm">
                  <div className="flex items-center justify-between text-xs text-stone-500">
                    <span className="font-semibold text-stone-800">
                      {note.author.name} ({note.author.role})
                    </span>
                    <span>
                      {new Date(note.createdAt).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-stone-700">
                    {note.content}
                  </p>
                </div>
              ))}

              {lead.notes.length === 0 && (
                <p className="py-4 text-sm text-stone-500">
                  No notes logged yet.
                </p>
              )}
            </div>
          </div>
        </div>

        <aside className="h-fit rounded-2xl border border-stone-200/90 bg-white p-6 shadow-2xs">
          <h2 className="text-base font-bold text-stone-900">
            Lead Status &amp; Follow-up
          </h2>
          <form onSubmit={handleUpdateLead} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="lead-status"
                className="block text-sm font-medium text-stone-700"
              >
                Status
              </label>
              <select
                id="lead-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as LeadStatus)}
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm"
              >
                <option value="NEW">NEW</option>
                <option value="CONTACTED">CONTACTED</option>
                <option value="CONVERTED">CONVERTED</option>
                <option value="LOST">LOST</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="lead-followup"
                className="block text-sm font-medium text-stone-700"
              >
                Follow-up Date
              </label>
              <input
                id="lead-followup"
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingLead}
              className="w-full rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 disabled:opacity-60"
            >
              {savingLead ? "Saving..." : "Update Lead"}
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
