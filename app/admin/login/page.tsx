import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { uiCardClass } from "@/components/ui";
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
    <main className={`mx-auto max-w-md p-6 ${uiCardClass}`}>
      <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
        Admin Login
      </h1>
      <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
        Dev-only password gate. TODO: replace with production-grade auth.
      </p>
      <div className="mt-5">
        <AdminLoginForm />
      </div>
    </main>
  );
}
