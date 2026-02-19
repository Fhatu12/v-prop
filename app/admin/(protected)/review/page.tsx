import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ListingStatus } from "@prisma/client";
import { uiSectionCardClass } from "@/components/ui";
import { toDisplayImageUrl } from "@/lib/format";
import { prisma } from "@/lib/prisma";

type PageProps = {
  searchParams?:
    | Promise<Record<string, string | string[] | undefined>>
    | Record<string, string | string[] | undefined>;
};

export const metadata: Metadata = {
  title: "Review Queue | Admin",
  description: "Review pending agent-submitted listings.",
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
  const successCode = getSingleSearchParam(resolvedSearchParams.success);
  const errorCode = getSingleSearchParam(resolvedSearchParams.error);
  const statusMessage = getStatusMessage(successCode, errorCode);

  const listings = await prisma.listing
    .findMany({
      where: {
        status: ListingStatus.PENDING_REVIEW,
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
          Pending Review
        </h2>
      </div>
      {statusMessage ? (
        <p className={`text-sm ${statusMessage.className}`}>
          {statusMessage.text}
        </p>
      ) : null}

      {listings.length === 0 ? (
        <p className="text-sm text-[color:var(--muted-foreground)]">
          No listings are waiting for review.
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
              {listings.map((listing) => (
                <tr
                  key={listing.id}
                  className="border-b border-[color:var(--border)] align-top"
                >
                  <td className="px-2 py-2">
                    <div className="relative h-14 w-20 overflow-hidden rounded-lg border border-[color:var(--border)]">
                      <Image
                        src={toDisplayImageUrl(
                          listing.listingImages[0]?.url,
                          listing.category,
                        )}
                        alt={listing.title}
                        fill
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
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
