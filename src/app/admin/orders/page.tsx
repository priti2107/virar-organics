import { Role } from "@prisma/client";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  AdminOrdersManager,
  type AdminOrderRow,
} from "@/components/admin/AdminOrdersManager";
import { auth } from "@/lib/auth";
import { getAllOrders } from "@/lib/services/orders";

export const metadata: Metadata = {
  title: "Admin Orders | Virar Organics",
  description: "Manage Virar Organics customer orders.",
};

async function AdminOrdersContent() {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    redirect("/login?callbackUrl=/admin/orders");
  }
  if (user.role === Role.SALES_EXECUTIVE) {
    redirect("/admin/leads");
  }
  if (user.role !== Role.ADMIN) {
    redirect("/");
  }

  const orders = await getAllOrders();
  const rows: AdminOrderRow[] = orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentMethod: order.paymentMethod,
    totalAmountInPaise: order.totalAmountInPaise,
    createdAt: order.createdAt.toISOString(),
    itemCount: order._count.items,
    customerName: order.user.name,
    customerEmail: order.user.email,
    paymentStatus: order.payment?.status ?? "PENDING",
  }));

  return <AdminOrdersManager initialOrders={rows} />;
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-xl bg-zinc-100" />
      }
    >
      <AdminOrdersContent />
    </Suspense>
  );
}
