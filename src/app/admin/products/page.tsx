import { Role } from "@prisma/client";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminProductsManager } from "@/components/admin/AdminProductsManager";
import { auth } from "@/lib/auth";
import { getAdminProducts, getCategories } from "@/lib/services/products";

export const metadata: Metadata = {
  title: "Admin Products | Virar Organics",
  description: "Manage Virar Organics catalog products and stock.",
};

async function AdminProductsContent() {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    redirect("/login?callbackUrl=/admin/products");
  }
  if (user.role === Role.SALES_EXECUTIVE) {
    redirect("/admin/leads");
  }
  if (user.role !== Role.ADMIN) {
    redirect("/");
  }

  const [products, categories] = await Promise.all([
    getAdminProducts(),
    getCategories(),
  ]);

  return (
    <AdminProductsManager
      initialProducts={products}
      categories={categories}
    />
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-xl bg-zinc-100" />
      }
    >
      <AdminProductsContent />
    </Suspense>
  );
}
