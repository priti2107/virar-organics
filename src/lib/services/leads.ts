import type { LeadStatus, Prisma } from "@prisma/client";
import { getTodayRange } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

const leadListSelect = {
  id: true,
  name: true,
  phone: true,
  email: true,
  productId: true,
  productName: true,
  requestedQuantity: true,
  message: true,
  status: true,
  followUpDate: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: { notes: true },
  },
} satisfies Prisma.LeadSelect;

const leadDetailSelect = {
  id: true,
  name: true,
  phone: true,
  email: true,
  productId: true,
  productName: true,
  requestedQuantity: true,
  message: true,
  status: true,
  followUpDate: true,
  createdAt: true,
  updatedAt: true,
  product: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
  notes: {
    select: {
      id: true,
      content: true,
      createdAt: true,
      author: {
        select: {
          id: true,
          name: true,
          role: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  },
} satisfies Prisma.LeadSelect;

export type LeadListItem = Prisma.LeadGetPayload<{
  select: typeof leadListSelect;
}>;

export type LeadDetail = Prisma.LeadGetPayload<{
  select: typeof leadDetailSelect;
}>;

export async function getLeads(filters?: {
  q?: string;
  status?: LeadStatus;
  followUp?: "all" | "today";
}): Promise<LeadListItem[]> {
  const where: Prisma.LeadWhereInput = {};

  if (filters?.q) {
    where.OR = [
      { name: { contains: filters.q, mode: "insensitive" } },
      { email: { contains: filters.q, mode: "insensitive" } },
      { phone: { contains: filters.q, mode: "insensitive" } },
      { productName: { contains: filters.q, mode: "insensitive" } },
    ];
  }

  if (filters?.status) {
    where.status = filters.status;
  }

  if (filters?.followUp === "today") {
    const { start, end } = getTodayRange();
    where.followUpDate = {
      gte: start,
      lte: end,
    };
  }

  return prisma.lead.findMany({
    where,
    select: leadListSelect,
    orderBy: [{ followUpDate: "asc" }, { createdAt: "desc" }],
  });
}

export async function getTodaysFollowUps(): Promise<LeadListItem[]> {
  return getLeads({ followUp: "today" });
}

export async function getLeadById(id: string): Promise<LeadDetail | null> {
  return prisma.lead.findUnique({
    where: { id },
    select: leadDetailSelect,
  });
}

export async function updateLeadById(
  id: string,
  data: {
    status?: LeadStatus;
    followUpDate?: Date | null;
  }
): Promise<LeadDetail | null> {
  const existing = await prisma.lead.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    return null;
  }

  return prisma.lead.update({
    where: { id },
    data: {
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.followUpDate !== undefined
        ? { followUpDate: data.followUpDate }
        : {}),
    },
    select: leadDetailSelect,
  });
}

export async function addNoteToLead(params: {
  leadId: string;
  authorId: string;
  content: string;
}) {
  const existing = await prisma.lead.findUnique({
    where: { id: params.leadId },
    select: { id: true },
  });

  if (!existing) {
    return null;
  }

  return prisma.leadNote.create({
    data: {
      leadId: params.leadId,
      authorId: params.authorId,
      content: params.content,
    },
    select: {
      id: true,
      content: true,
      createdAt: true,
      author: {
        select: {
          id: true,
          name: true,
          role: true,
        },
      },
    },
  });
}
