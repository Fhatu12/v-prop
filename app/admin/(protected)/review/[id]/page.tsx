import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  approvePublishListing,
  rejectListing,
  requestChangesListing,
} from "@/app/admin/(protected)/review/actions";
import {
  uiButtonDangerClass,
  uiButtonPrimaryClass,
  uiButtonSecondaryClass,
  uiInputClass,
  uiSectionCardClass,
} from "@/components/ui";
import { getAdminCsrfTokenFromCookie } from "@/lib/admin-auth-server";
import { toDisplayImageUrl } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getVhembePropertyImageAlt } from "@/lib/vhembe-property-images";

type PageProps = {
  params: Promise<{ id: string }> | { id: string };
  searchParams?:
    | Promise<Record<string, string | string[] | undefined>>
    | Record<string, string | string[] | undefined>;
};

export const metadata: Metadata = {
  title: "Review Listing | Admin",
  description: "Review and moderate agent listing submissions.",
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

function getErrorMessage(errorCode: string | undefined): string | null {
  if (!errorCode) {
    return null;
  }
  if (errorCode === "invalid_review_note") {
    return "Review note must be between 1 and 800 characters.";
  }
  if (errorCode === "not_reviewable") {
    return "Only draft and pending-review listings can be changed here.";
  }
  if (errorCode === "agent_not_ppra_verified") {
    return "This practitioner is not marked as PPRA-verified for live portal launch. Update the listing agent first.";
  }

  return "Unable to complete that review action.";
}

export default async function AdminReviewListingPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const errorCode = getSingleSearchParam(resolvedSearchParams.error);
  const errorMessage = getErrorMessage(errorCode);

  const listing = await prisma.listing.findUnique({
    where: {
      id,
    },
    include: {
      location: true,
      agent: true,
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

  const csrfToken = await getAdminCsrfTokenFromCookie();
  const canRunReviewActions =
    listing.status === "PENDING_REVIEW" || listing.status === "DRAFT";

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
          Review listing
        </h2>
        <Link href="/admin/review" className={uiButtonSecondaryClass}>
          Back to queue
        </Link>
      </div>

      {errorMessage ? (
        <p className="text-sm text-[color:var(--danger)]">{errorMessage}</p>
      ) : null}

      <section className={`space-y-4 ${uiSectionCardClass}`}>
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
        <div className="grid gap-3 md:grid-cols-2">
          <p className="text-sm">
            <span className="font-medium">Title:</span> {listing.title}
          </p>
          <p className="text-sm">
            <span className="font-medium">Price:</span> R{" "}
            {listing.price.toLocaleString()}
          </p>
          <p className="text-sm">
            <span className="font-medium">Type:</span> {listing.saleType} /{" "}
            {listing.category}
          </p>
          <p className="text-sm">
            <span className="font-medium">Property:</span>{" "}
            {listing.propertyType}
          </p>
          <p className="text-sm md:col-span-2">
            <span className="font-medium">Location:</span> {listing.addressText}
            , {listing.location.area}, {listing.location.town},{" "}
            {listing.location.district}, {listing.location.province}
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium">Description</p>
          <p className="whitespace-pre-line text-sm text-[color:var(--muted-foreground)]">
            {listing.description || "No description provided."}
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium">Agent</p>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            {listing.agent.name} ({listing.agent.agencyName})
          </p>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            {listing.agent.email} | {listing.agent.phone}
          </p>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            Launch verification:{" "}
            <span className="font-medium text-[color:var(--foreground)]">
              {listing.agent.ppraVerifiedAt
                ? `PPRA verified on ${listing.agent.ppraVerifiedAt.toLocaleDateString("en-ZA")}`
                : "Verification required before public publish"}
            </span>
          </p>
          {!listing.agent.ppraVerifiedAt ? (
            <p className="text-xs text-[color:var(--muted-foreground)]">
              Use{" "}
              <Link
                href={`/admin/listings/${listing.id}`}
                className="font-medium underline"
              >
                Edit listing
              </Link>{" "}
              to mark the practitioner as launch-verified before approving this
              listing.
            </p>
          ) : null}
        </div>
        {listing.reviewNote ? (
          <div className="space-y-1">
            <p className="text-sm font-medium">Current review note</p>
            <p className="whitespace-pre-line text-sm text-[color:var(--muted-foreground)]">
              {listing.reviewNote}
            </p>
          </div>
        ) : null}
      </section>

      <section className={`space-y-3 ${uiSectionCardClass}`}>
        <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
          Images
        </h3>
        {listing.listingImages.length < 1 ? (
          <p className="text-sm text-[color:var(--muted-foreground)]">
            No images uploaded.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {listing.listingImages.map((image, index) => {
              const imageSrc = toDisplayImageUrl(image.url, listing.category);
              const imageAlt = getVhembePropertyImageAlt(
                imageSrc,
                `${listing.propertyType} listing photo ${index + 1}`,
              );

              return (
                <li key={image.id} className="space-y-1">
                  <div className="relative h-36 overflow-hidden rounded-xl border border-[color:var(--border)]">
                    <Image
                      src={imageSrc}
                      alt={imageAlt}
                      fill
                      unoptimized={imageSrc.endsWith(".svg")}
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <p className="text-xs text-[color:var(--muted-foreground)]">
                    Image {index + 1}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className={`space-y-4 ${uiSectionCardClass}`}>
        <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
          Review Actions
        </h3>
        {!canRunReviewActions ? (
          <p className="text-sm text-[color:var(--muted-foreground)]">
            {listing.status === "ACTIVE"
              ? "This listing is already active; review actions are hidden."
              : "Only draft and pending-review listings can be changed here."}
          </p>
        ) : (
          <div className="space-y-4">
            <form action={approvePublishListing} className="space-y-2">
              <input type="hidden" name="listingId" value={listing.id} />
              <input type="hidden" name="csrfToken" value={csrfToken} />
              <p className="text-sm text-[color:var(--muted-foreground)]">
                Publish this listing immediately once the practitioner has been
                marked as PPRA-verified for live portal launch.
              </p>
              <button type="submit" className={uiButtonPrimaryClass}>
                Approve and publish
              </button>
            </form>

            <form action={requestChangesListing} className="space-y-2">
              <input type="hidden" name="listingId" value={listing.id} />
              <input type="hidden" name="csrfToken" value={csrfToken} />
              <label className="space-y-1 text-sm">
                <span className="font-medium">Request changes note</span>
                <textarea
                  name="reviewNote"
                  required
                  minLength={1}
                  maxLength={800}
                  rows={4}
                  className={uiInputClass}
                />
              </label>
              <button type="submit" className={uiButtonSecondaryClass}>
                Request changes
              </button>
            </form>

            <form action={rejectListing} className="space-y-2">
              <input type="hidden" name="listingId" value={listing.id} />
              <input type="hidden" name="csrfToken" value={csrfToken} />
              <label className="space-y-1 text-sm">
                <span className="font-medium">Rejection note</span>
                <textarea
                  name="reviewNote"
                  required
                  minLength={1}
                  maxLength={800}
                  rows={4}
                  className={uiInputClass}
                />
              </label>
              <button type="submit" className={uiButtonDangerClass}>
                Reject listing
              </button>
            </form>
          </div>
        )}
      </section>
    </section>
  );
}
