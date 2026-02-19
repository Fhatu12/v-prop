import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AgentListingForm } from "@/components/agent/agent-listing-form";
import {
  deleteAgentListingAction,
  submitAgentListingForReviewAction,
  updateAgentListingAction,
} from "@/app/agent/(protected)/listings/actions";
import {
  uiButtonDangerClass,
  uiButtonPrimaryClass,
  uiButtonSecondaryClass,
  uiSectionCardClass,
} from "@/components/ui";
import {
  ensureAgentCsrfCookie,
  getAuthenticatedAgentUser,
} from "@/lib/agent-auth-server";
import { mapListingToAgentFormValues } from "@/lib/agent-listings";
import { prisma } from "@/lib/prisma";

type PageProps = {
  params: Promise<{ id: string }> | { id: string };
};

export const metadata: Metadata = {
  title: "Edit Draft | Agent Portal",
  description: "Edit your own draft listing and submit for review.",
};

export default async function AgentEditListingPage({ params }: PageProps) {
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    redirect("/agent/login");
  }

  const { id } = await params;
  const listing = await prisma.listing.findFirst({
    where: {
      id,
      agentId: user.agentId,
    },
    include: {
      location: true,
    },
  });

  if (!listing) {
    notFound();
  }

  const csrfToken = await ensureAgentCsrfCookie();
  const formValues = mapListingToAgentFormValues(listing);
  const isDraft = listing.status === "DRAFT";

  return (
    <section className="space-y-4">
      <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
        {isDraft ? "Edit draft listing" : "Listing details"}
      </h2>

      {isDraft ? (
        <>
          <AgentListingForm
            mode="edit"
            listingId={listing.id}
            csrfToken={csrfToken}
            values={formValues}
            action={updateAgentListingAction}
          />

          <section
            className={`flex flex-wrap items-center gap-2 border-dashed ${uiSectionCardClass}`}
          >
            <form action={submitAgentListingForReviewAction}>
              <input type="hidden" name="listingId" value={listing.id} />
              <input type="hidden" name="csrfToken" value={csrfToken} />
              <button type="submit" className={uiButtonPrimaryClass}>
                Submit for review
              </button>
            </form>
            <form action={deleteAgentListingAction}>
              <input type="hidden" name="listingId" value={listing.id} />
              <input type="hidden" name="csrfToken" value={csrfToken} />
              <button type="submit" className={uiButtonDangerClass}>
                Delete draft
              </button>
            </form>
            <Link href="/agent/listings" className={uiButtonSecondaryClass}>
              Back to listings
            </Link>
          </section>
        </>
      ) : (
        <section className={`space-y-3 ${uiSectionCardClass}`}>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            This listing is{" "}
            <span className="font-medium">{listing.status}</span> and can no
            longer be edited in the agent portal.
          </p>
          <Link href="/agent/listings" className={uiButtonSecondaryClass}>
            Back to listings
          </Link>
        </section>
      )}
    </section>
  );
}
