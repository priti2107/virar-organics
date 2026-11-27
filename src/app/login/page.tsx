import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign In | Virar Organics",
  description: "Sign in to your Virar Organics account.",
};

export default function LoginPage() {
  return (
    <section className="mx-auto flex max-w-md flex-col px-4 py-14 sm:px-6">
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Sign in
          </h1>
          <p className="text-sm text-zinc-600">
            Access your Virar Organics account.
          </p>
        </div>

        <Suspense
          fallback={<div className="h-52 animate-pulse rounded-md bg-zinc-100" />}
        >
          <LoginForm />
        </Suspense>
      </div>
    </section>
  );
}
