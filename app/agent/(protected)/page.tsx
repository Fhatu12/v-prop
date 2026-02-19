import { redirect } from "next/navigation";
import { uiCardClass, uiSectionCardClass } from "@/components/ui";
import { getAuthenticatedAgentUser } from "@/lib/agent-auth-server";
import { prisma } from "@/lib/prisma";

export default async function AgentDashboardPage() {
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    redirect("/agent/login");
  }

  const [draftCount, pendingCount, activeCount] = await Promise.all([
    prisma.listing.count({
      where: {
        agentId: user.agentId,
        status: "DRAFT",
      },
    }),
    prisma.listing.count({
      where: {
        agentId: user.agentId,
        status: "PENDING_REVIEW",
      },
    }),
    prisma.listing.count({
      where: {
        agentId: user.agentId,
        status: "ACTIVE",
      },
    }),
  ]);

  return (
    <section className={`space-y-4 ${uiSectionCardClass}`}>
      <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
        Dashboard
      </h2>
      <p className="text-sm text-[color:var(--muted-foreground)]">
        Manage only your own listing drafts and submit them for admin review.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <article className={`p-4 ${uiCardClass}`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Drafts
          </p>
          <p className="mt-1 text-2xl font-semibold text-[color:var(--foreground)]">
            {draftCount}
          </p>
        </article>
        <article className={`p-4 ${uiCardClass}`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Pending review
          </p>
          <p className="mt-1 text-2xl font-semibold text-[color:var(--foreground)]">
            {pendingCount}
          </p>
        </article>
        <article className={`p-4 ${uiCardClass}`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Active
          </p>
          <p className="mt-1 text-2xl font-semibold text-[color:var(--foreground)]">
            {activeCount}
          </p>
        </article>
      </div>
    </section>
  );
}
