import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAgentAction } from "@/app/agent/actions";
import { uiButtonSecondaryClass, uiSectionCardClass } from "@/components/ui";
import {
  ensureAgentCsrfCookie,
  getAuthenticatedAgentUser,
} from "@/lib/agent-auth-server";

export default async function AgentProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    redirect("/agent/login");
  }
  const csrfToken = await ensureAgentCsrfCookie();

  return (
    <main className="space-y-6">
      <section
        className={`flex flex-wrap items-center justify-between gap-3 ${uiSectionCardClass}`}
      >
        <div>
          <h1 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
            Agent Portal
          </h1>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            Signed in as {user.email}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/agent" className={uiButtonSecondaryClass}>
            Dashboard
          </Link>
          <Link href="/agent/listings" className={uiButtonSecondaryClass}>
            Listings
          </Link>
          <Link href="/agent/subscription" className={uiButtonSecondaryClass}>
            Subscription
          </Link>
          <form action={logoutAgentAction}>
            <input type="hidden" name="csrfToken" value={csrfToken} />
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
