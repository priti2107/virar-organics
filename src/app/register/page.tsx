import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Create Account | Virar Organics",
  description: "Register a customer account with Virar Organics.",
};

export default function RegisterPage() {
  return (
    <section className="mx-auto flex max-w-md flex-col px-4 py-14 sm:px-6">
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Create an account
          </h1>
          <p className="text-sm text-zinc-600">
            Register as a Virar Organics customer to shop and track orders.
          </p>
        </div>

        <RegisterForm />
      </div>
    </section>
  );
}
