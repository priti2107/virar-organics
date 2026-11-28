import { Role } from "@prisma/client";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  AdminLeadsManager,
  type LeadRow,
} from "@/components/admin/AdminLeadsManager";
import { auth } from "@/lib/auth";
import { getLeads } from "@/lib/services/leads";
import { leadQuerySchema } from "@/validators/lead";

export const metadata: Metadata = {
  title: "CRM Leads | Virar Organics",
  description: "Manage bulk enquiry leads and follow-ups.",
};

async function AdminLeadsContent({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    status?: string | string[];
    followUp?: string | string[];
  }>;
}) {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    redirect("/login?callbackUrl=/admin/leads");
  }
  if (user.role !== Role.ADMIN && user.role !== Role.SALES_EXECUTIVE) {
    redirect("/");
  }

  const raw = await searchParams;
  const parsed = leadQuerySchema.safeParse({
    q: Array.isArray(raw.q) ? raw.q[0] : raw.q,
    status: (Array.isArray(raw.status) ? raw.status[0] : raw.status) || undefined,
    followUp: Array.isArray(raw.followUp) ? raw.followUp[0] : raw.followUp,
  });

  const filters = parsed.success
    ? parsed.data
    : { q: undefined, status: undefined, followUp: "all" as const };

  const leads = await getLeads(filters);

  const rows: LeadRow[] = leads.map((lead) => ({
    id: lead.id,
    name: lead.name,
    phone: lead.phone,
    email: lead.email,
    productName: lead.productName,
    requestedQuantity: lead.requestedQuantity,
    status: lead.status,
    followUpDate: lead.followUpDate ? lead.followUpDate.toISOString() : null,
    createdAt: lead.createdAt.toISOString(),
    notesCount: lead._count.notes,
  }));

  return (
    <AdminLeadsManager
      key={`${filters.q ?? ""}::${filters.status ?? ""}::${filters.followUp}`}
      leads={rows}
      currentQuery={filters.q}
      currentStatus={filters.status}
      currentFollowUp={filters.followUp}
    />
  );
}

export default function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    status?: string | string[];
    followUp?: string | string[];
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-xl bg-zinc-100" />
      }
    >
      <AdminLeadsContent searchParams={searchParams} />
    </Suspense>
  );
}
