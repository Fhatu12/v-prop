import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { isAdminAuthenticated } from "@/lib/admin-auth-server";

export const metadata: Metadata = {
  title: "Admin Login | v-property",
  description: "Development-only admin login for managing listing data.",
};

export default async function AdminLoginPage() {
  if (await isAdminAuthenticated()) {
    redirect("/admin/listings");
  }

  return (
    <main className="mx-auto max-w-md rounded-xl border border-[var(--border)] bg-white p-6">
      <h1 className="text-xl font-semibold text-slate-900">Admin Login</h1>
      <p className="mt-2 text-sm text-slate-600">
        Dev-only password gate. TODO: replace with production-grade auth.
      </p>
      <div className="mt-5">
        <AdminLoginForm />
      </div>
    </main>
  );
}
