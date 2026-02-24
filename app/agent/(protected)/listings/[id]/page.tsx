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
import { getImageUrls } from "@/lib/format";
import { mapListingToAgentFormValues } from "@/lib/agent-listings";
import {
  getLocalMunicipalityOptions,
  getSubAreaOptions,
  getVhembeTownDirectory,
} from "@/lib/listings";
import { prisma } from "@/lib/prisma";
import { isAgentSubscriptionActive } from "@/lib/subscription";

type PageProps = {
  params: Promise<{ id: string }> | { id: string };
  searchParams?:
    | Promise<Record<string, string | string[] | undefined>>
    | Record<string, string | string[] | undefined>;
};

export const metadata: Metadata = {
  title: "Edit Draft | Agent Portal",
  description: "Edit your own draft listing and submit for review.",
};

function getSingleSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function getStatusPillClass(status: string): string {
  if (status === "PENDING_REVIEW") {
    return "border-amber-500/40 bg-amber-500/10 text-amber-700";
  }
  if (status === "ACTIVE") {
    return "border-emerald-500/40 bg-emerald-500/10 text-emerald-700";
  }
  if (status === "DRAFT") {
    return "border-slate-500/40 bg-slate-500/10 text-slate-700";
  }
  if (status === "REJECTED") {
    return "border-red-500/40 bg-red-500/10 text-red-700";
  }

  return "border-[color:var(--border)] bg-[color:var(--muted)] text-[color:var(--foreground)]";
}

export default async function AgentEditListingPage({
  params,
  searchParams,
}: PageProps) {
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    redirect("/agent/login");
  }

  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  let listing = await prisma.listing.findFirst({
    where: {
      id,
      agentId: user.agentId,
    },
    include: {
      location: true,
      listingImages: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          url: true,
          sortOrder: true,
        },
      },
    },
  });

  if (!listing) {
    notFound();
  }

  if (listing.status === "DRAFT" && listing.listingImages.length < 1) {
    const legacyImageUrls = getImageUrls(listing.images);
    if (legacyImageUrls.length > 0) {
      await prisma.listingImage.createMany({
        data: legacyImageUrls.map((url, index) => ({
          listingId: id,
          url,
          sortOrder: index,
        })),
      });
      listing = await prisma.listing.findFirst({
        where: {
          id,
          agentId: user.agentId,
        },
        include: {
          location: true,
          listingImages: {
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
            select: {
              id: true,
              url: true,
              sortOrder: true,
            },
          },
        },
      });
      if (!listing) {
        notFound();
      }
    }
  }

  const csrfToken = await ensureAgentCsrfCookie();
  const formValues = mapListingToAgentFormValues(listing);
  const [localMunicipalityOptions, townEntries] = await Promise.all([
    getLocalMunicipalityOptions().catch(() => []),
    getVhembeTownDirectory().catch(() => []),
  ]);
  const townOptionsByMunicipality = townEntries.reduce<
    Record<string, string[]>
  >((accumulator, entry) => {
    if (!entry.localMunicipality) {
      return accumulator;
    }

    if (!accumulator[entry.localMunicipality]) {
      accumulator[entry.localMunicipality] = [];
    }

    if (!accumulator[entry.localMunicipality].includes(entry.town)) {
      accumulator[entry.localMunicipality].push(entry.town);
    }

    return accumulator;
  }, {});
  Object.keys(townOptionsByMunicipality).forEach((municipality) => {
    townOptionsByMunicipality[municipality].sort((left, right) =>
      left.localeCompare(right),
    );
  });
  const subAreaOptionsEntries = await Promise.all(
    townEntries
      .filter((entry) => Boolean(entry.localMunicipality))
      .map(async (entry) => {
        const localMunicipality = entry.localMunicipality as string;
        const subAreaOptions = await getSubAreaOptions(
          localMunicipality,
          entry.town,
        );
        return {
          key: `${localMunicipality}|${entry.town}`,
          options: subAreaOptions,
        };
      }),
  );
  const subAreaOptionsByLocation = Object.fromEntries(
    subAreaOptionsEntries.map((entry) => [entry.key, entry.options]),
  );
  const isDraft = listing.status === "DRAFT";
  const submissionErrorCode = getSingleSearchParam(resolvedSearchParams.error);
  const submissionError =
    submissionErrorCode === "images_required"
      ? "Add at least 3 photos before submitting for review."
      : submissionErrorCode === "location_required"
        ? "Set local municipality and town before submitting for review."
        : submissionErrorCode === "subscription_required"
          ? "Active subscription required to submit listing for review."
          : undefined;
  const subscriptionActive = await isAgentSubscriptionActive(user.agentId);
  const canSubmitForReview = isDraft && subscriptionActive;

  return (
    <section className="space-y-4">
      <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
        {isDraft ? "Edit draft listing" : "Listing details"}
      </h2>
      <section className={`space-y-2 ${uiSectionCardClass}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-[color:var(--muted-foreground)]">
            Status:
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusPillClass(
              listing.status,
            )}`}
          >
            {listing.status}
          </span>
        </div>
        {listing.reviewNote ? (
          <p className="whitespace-pre-line text-sm text-[color:var(--muted-foreground)]">
            <span className="font-medium text-[color:var(--foreground)]">
              Review note:
            </span>{" "}
            {listing.reviewNote}
          </p>
        ) : null}
      </section>

      {isDraft ? (
        <>
          {submissionError ? (
            <p className="text-sm text-[color:var(--danger)]">
              {submissionError}
            </p>
          ) : null}
          <AgentListingForm
            mode="edit"
            listingId={listing.id}
            csrfToken={csrfToken}
            values={formValues}
            action={updateAgentListingAction}
            localMunicipalityOptions={localMunicipalityOptions}
            townOptionsByMunicipality={townOptionsByMunicipality}
            subAreaOptionsByLocation={subAreaOptionsByLocation}
            initialImages={listing.listingImages}
          />

          <section
            className={`flex flex-wrap items-center gap-2 border-dashed ${uiSectionCardClass}`}
          >
            <form action={submitAgentListingForReviewAction}>
              <input type="hidden" name="listingId" value={listing.id} />
              <input type="hidden" name="csrfToken" value={csrfToken} />
              <button
                type="submit"
                className={uiButtonPrimaryClass}
                disabled={!canSubmitForReview}
              >
                Submit for review
              </button>
            </form>
            {!subscriptionActive ? (
              <p className="text-sm text-[color:var(--muted-foreground)]">
                Activate billing before submitting.{" "}
                <Link
                  href="/agent/subscription"
                  className="text-[color:var(--primary)] underline"
                >
                  Manage subscription
                </Link>
              </p>
            ) : null}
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
            {listing.status === "REJECTED"
              ? "This listing was rejected and is read-only in the agent portal."
              : `This listing is ${listing.status} and can no longer be edited in the agent portal.`}
          </p>
          <Link href="/agent/listings" className={uiButtonSecondaryClass}>
            Back to listings
          </Link>
        </section>
      )}
    </section>
  );
}
