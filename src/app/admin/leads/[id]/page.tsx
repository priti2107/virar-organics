import { Role } from "@prisma/client";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import {
  LeadDetailManager,
  type LeadDetailData,
} from "@/components/admin/LeadDetailManager";
import { auth } from "@/lib/auth";
import { getLeadById } from "@/lib/services/leads";

export const metadata: Metadata = {
  title: "Lead Details | Virar Organics",
  description: "View and update bulk enquiry lead details and notes.",
};

async function LeadDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    redirect(`/login?callbackUrl=/admin/leads/${id}`);
  }
  if (user.role !== Role.ADMIN && user.role !== Role.SALES_EXECUTIVE) {
    redirect("/");
  }

  const lead = await getLeadById(id);
  if (!lead) {
    notFound();
  }

  const initialLead: LeadDetailData = {
    id: lead.id,
    name: lead.name,
    phone: lead.phone,
    email: lead.email,
    productName: lead.productName,
    requestedQuantity: lead.requestedQuantity,
    message: lead.message,
    status: lead.status,
    followUpDate: lead.followUpDate ? lead.followUpDate.toISOString() : null,
    createdAt: lead.createdAt.toISOString(),
    notes: lead.notes.map((n) => ({
      id: n.id,
      content: n.content,
      createdAt: n.createdAt.toISOString(),
      author: n.author,
    })),
  };

  return <LeadDetailManager initialLead={initialLead} />;
}

export default function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-xl bg-zinc-100" />
      }
    >
      <LeadDetailContent params={params} />
    </Suspense>
  );
}
