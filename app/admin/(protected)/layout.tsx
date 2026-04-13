import Link from "next/link";
import { logoutAdminAction } from "@/app/admin/actions";
import { uiButtonSecondaryClass, uiSectionCardClass } from "@/components/ui";

export default function AdminProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="space-y-6">
      <section
        className={`flex flex-wrap items-center justify-between gap-3 ${uiSectionCardClass}`}
      >
        <div>
          <h1 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
            Admin
          </h1>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            Dev-only listing management workspace.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/listings" className={uiButtonSecondaryClass}>
            Listings
          </Link>
          <Link href="/admin/leads" className={uiButtonSecondaryClass}>
            Lead Inbox
          </Link>
          <Link href="/admin/review" className={uiButtonSecondaryClass}>
            Review Queue
          </Link>
          <Link href="/admin/audit" className={uiButtonSecondaryClass}>
            Audit Log
          </Link>
          <form action={logoutAdminAction}>
            <button type="submit" className={uiButtonSecondaryClass}>
              Logout
            </button>
          </form>
        </div>
      </section>
      {children}
    </main>
  );
}
