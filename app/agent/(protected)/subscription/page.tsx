import type { Metadata } from "next";
import Link from "next/link";
import { SubscriptionActions } from "@/components/agent/subscription-actions";
import { uiErrorTextClass, uiSectionCardClass } from "@/components/ui";
import { getAuthenticatedAgentUser } from "@/lib/agent-auth-server";
import { getAgentSubscription } from "@/lib/subscription";

type PageProps = {
  searchParams?:
    | Promise<Record<string, string | string[] | undefined>>
    | Record<string, string | string[] | undefined>;
};

export const metadata: Metadata = {
  title: "Subscription | Agent Portal",
  description: "Manage your v-property subscription.",
};

function getSingleSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

export default async function AgentSubscriptionPage({
  searchParams,
}: PageProps) {
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    return null;
  }

  const resolvedSearchParams = searchParams ? await searchParams : {};
  const errorCode = getSingleSearchParam(resolvedSearchParams.error);
  const successCode = getSingleSearchParam(resolvedSearchParams.success);
  const canceledCode = getSingleSearchParam(resolvedSearchParams.canceled);
  const subscription = await getAgentSubscription(user.agentId);

  return (
    <section className="space-y-4">
      <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
        Subscription
      </h2>

      {errorCode === "subscription_required" ? (
        <p className={`text-sm ${uiErrorTextClass}`}>
          Active subscription required to submit listing for review.
        </p>
      ) : null}
      {successCode === "1" ? (
        <p className="text-sm text-[color:var(--accent-foreground)]">
          Checkout completed. Subscription status will update after webhook
          sync.
        </p>
      ) : null}
      {canceledCode === "1" ? (
        <p className="text-sm text-[color:var(--muted-foreground)]">
          Checkout was canceled.
        </p>
      ) : null}

      <section className={`space-y-2 ${uiSectionCardClass}`}>
        <p className="text-sm">
          <span className="font-medium">Plan:</span>{" "}
          {subscription?.plan.name || "None"}
        </p>
        <p className="text-sm">
          <span className="font-medium">Status:</span>{" "}
          {subscription?.status || "NONE"}
        </p>
        <p className="text-sm">
          <span className="font-medium">Next billing date:</span>{" "}
          {subscription?.currentPeriodEnd
            ? new Date(subscription.currentPeriodEnd).toLocaleDateString()
            : "N/A"}
        </p>

        <SubscriptionActions
          canManageBilling={Boolean(subscription?.stripeCustomerId)}
        />
      </section>

      <Link
        href="/agent/listings"
        className="text-sm text-[color:var(--primary)] underline"
      >
        Back to listings
      </Link>
    </section>
  );
}
