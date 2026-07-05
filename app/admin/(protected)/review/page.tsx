import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ListingStatus } from "@prisma/client";
import { uiButtonSecondaryClass, uiSectionCardClass } from "@/components/ui";
import { toDisplayImageUrl } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getVhembePropertyImageAlt } from "@/lib/vhembe-property-images";

type PageProps = {
  searchParams?:
    | Promise<Record<string, string | string[] | undefined>>
    | Record<string, string | string[] | undefined>;
};

export const metadata: Metadata = {
  title: "Review Queue | Admin",
  description: "Review pending agent-submitted listings.",
};

const reviewStatusFilters = [
  ListingStatus.PENDING_REVIEW,
  ListingStatus.DRAFT,
  ListingStatus.REJECTED,
  ListingStatus.ACTIVE,
] as const;

const reviewStatusLabels: Record<(typeof reviewStatusFilters)[number], string> =
  {
    PENDING_REVIEW: "Pending Review",
    DRAFT: "Draft",
    REJECTED: "Rejected",
    ACTIVE: "Active",
  };

function getSingleSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function getStatusMessage(
  successCode: string | undefined,
  errorCode: string | undefined,
): { text: string; className: string } | null {
  if (successCode === "approved") {
    return {
      text: "Listing approved and published.",
      className: "text-[color:var(--accent-foreground)]",
    };
  }
  if (successCode === "requested_changes") {
    return {
      text: "Listing returned to draft with review notes.",
      className: "text-[color:var(--accent-foreground)]",
    };
  }
  if (successCode === "rejected") {
    return {
      text: "Listing rejected with review notes.",
      className: "text-[color:var(--accent-foreground)]",
    };
  }
  if (errorCode) {
    return {
      text: "Unable to complete that review action.",
      className: "text-[color:var(--danger)]",
    };
  }

  return null;
}

export default async function AdminReviewQueuePage({
  searchParams,
}: PageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const requestedStatus = getSingleSearchParam(resolvedSearchParams.status);
  const selectedStatus = reviewStatusFilters.includes(
    requestedStatus as (typeof reviewStatusFilters)[number],
  )
    ? (requestedStatus as (typeof reviewStatusFilters)[number])
    : ListingStatus.PENDING_REVIEW;
  const successCode = getSingleSearchParam(resolvedSearchParams.success);
  const errorCode = getSingleSearchParam(resolvedSearchParams.error);
  const statusMessage = getStatusMessage(successCode, errorCode);

  const listings = await prisma.listing
    .findMany({
      where: {
        status: selectedStatus,
      },
      include: {
        agent: true,
        location: true,
        listingImages: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          take: 1,
          select: {
            url: true,
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
    })
    .catch(() => []);

  return (
    <section className={`space-y-4 ${uiSectionCardClass}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
          {reviewStatusLabels[selectedStatus]}
        </h2>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {reviewStatusFilters.map((status) => {
          const isActive = status === selectedStatus;
          return (
            <Link
              key={status}
              href={`/admin/review?status=${status}`}
              className={`${uiButtonSecondaryClass} ${
                isActive
                  ? "border-[color:var(--ring)] ring-1 ring-[color:var(--ring)]"
                  : ""
              }`}
            >
              {reviewStatusLabels[status]}
            </Link>
          );
        })}
      </div>
      {statusMessage ? (
        <p className={`text-sm ${statusMessage.className}`}>
          {statusMessage.text}
        </p>
      ) : null}

      {listings.length === 0 ? (
        <p className="text-sm text-[color:var(--muted-foreground)]">
          No listings found for this status.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-[color:var(--border)] text-[color:var(--muted-foreground)]">
                <th className="px-2 py-2 font-medium">Image</th>
                <th className="px-2 py-2 font-medium">Title</th>
                <th className="px-2 py-2 font-medium">Agent</th>
                <th className="px-2 py-2 font-medium">Town</th>
                <th className="px-2 py-2 font-medium">Type</th>
                <th className="px-2 py-2 font-medium">Price</th>
                <th className="px-2 py-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((listing) => {
                const listingImageSrc = toDisplayImageUrl(
                  listing.listingImages[0]?.url,
                  listing.category,
                );
                const listingImageAlt = getVhembePropertyImageAlt(
                  listingImageSrc,
                  `${listing.propertyType} listing preview`,
                );

                return (
                  <tr
                    key={listing.id}
                    className="border-b border-[color:var(--border)] align-top"
                  >
                    <td className="px-2 py-2">
                      <div className="relative h-14 w-20 overflow-hidden rounded-lg border border-[color:var(--border)]">
                        <Image
                          src={listingImageSrc}
                          alt={listingImageAlt}
                          fill
                          unoptimized={listingImageSrc.endsWith(".svg")}
                          sizes="80px"
                          className="object-cover"
                        />
                      </div>
                    </td>
                    <td className="px-2 py-2">{listing.title}</td>
                    <td className="px-2 py-2">
                      {listing.agent.name}
                      <div className="text-xs text-[color:var(--muted-foreground)]">
                        {listing.agent.email}
                      </div>
                      <div
                        className={`text-xs ${
                          listing.agent.ppraVerifiedAt
                            ? "text-emerald-700"
                            : "text-amber-700"
                        }`}
                      >
                        {listing.agent.ppraVerifiedAt
                          ? "PPRA launch verified"
                          : "Verification required"}
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      {listing.location.town}, {listing.location.area}
                    </td>
                    <td className="px-2 py-2">
                      {listing.saleType} / {listing.category}
                    </td>
                    <td className="px-2 py-2">
                      R {listing.price.toLocaleString()}
                    </td>
                    <td className="px-2 py-2">
                      <Link
                        href={`/admin/review/${listing.id}`}
                        className="font-medium text-[color:var(--primary)]"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
