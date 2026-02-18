import Link from "next/link";
import { logoutAdminAction } from "@/app/admin/actions";

export default function AdminProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-white p-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Admin</h1>
          <p className="text-sm text-slate-600">
            Dev-only listing management workspace.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/listings"
            className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
          >
            Listings
          </Link>
          <form action={logoutAdminAction}>
            <button
              type="submit"
              className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
            >
              Logout
            </button>
          </form>
        </div>
      </section>
      {children}
    </main>
  );
}
