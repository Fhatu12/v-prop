import type { Metadata } from "next";
import { ListingStatus } from "@prisma/client";
import Link from "next/link";
import { uiButtonPrimaryClass, uiSectionCardClass } from "@/components/ui";
import {
  formatListingIsoDate,
  getListingFreshnessState,
  listingFreshnessWindowDays,
} from "@/lib/listing-freshness";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Admin Listings | v-property",
  description: "Create and update listing records in development.",
};

function formatNumberWithGrouping(value: number) {
  const [wholePart, decimalPart] = value.toString().split(".");
  const groupedWholePart = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimalPart ? `${groupedWholePart}.${decimalPart}` : groupedWholePart;
}

function getFreshnessPillClass(isStale: boolean): string {
  return isStale
    ? "border-amber-500/40 bg-amber-500/10 text-amber-700"
    : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700";
}

export default async function AdminListingsPage() {
  const listings = await prisma.listing
    .findMany({
      include: {
        location: true,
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
          Listings
        </h2>
        <Link href="/admin/listings/new" className={uiButtonPrimaryClass}>
          New listing
        </Link>
      </div>
      <p className="text-sm text-[color:var(--muted-foreground)]">
        Active live listings older than {listingFreshnessWindowDays} days since
        the last publish or update are marked as needing refresh. Use Edit after
        verifying a live listing is still current.
      </p>

      {listings.length === 0 ? (
        <p className="text-sm text-[color:var(--muted-foreground)]">
          No listings available.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-[color:var(--border)] text-[color:var(--muted-foreground)]">
                <th className="px-2 py-2 font-medium">Title</th>
                <th className="px-2 py-2 font-medium">Town</th>
                <th className="px-2 py-2 font-medium">Sale Type</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium">Featured</th>
                <th className="px-2 py-2 font-medium">Published</th>
                <th className="px-2 py-2 font-medium">Last Confirmed</th>
                <th className="px-2 py-2 font-medium">Freshness</th>
                <th className="px-2 py-2 font-medium">Price</th>
                <th className="px-2 py-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((listing) => {
                const isLiveListing =
                  listing.status === ListingStatus.ACTIVE && !!listing.publishedAt;
                const freshness = isLiveListing
                  ? getListingFreshnessState({
                      updatedAt: listing.updatedAt,
                      publishedAt: listing.publishedAt,
                    })
                  : null;

                return (
                  <tr
                    key={listing.id}
                    className="border-b border-[color:var(--border)]"
                  >
                    <td className="px-2 py-2">{listing.title}</td>
                    <td className="px-2 py-2">
                      {listing.location.town}, {listing.location.area}
                    </td>
                    <td className="px-2 py-2">{listing.saleType}</td>
                    <td className="px-2 py-2">{listing.status}</td>
                    <td className="px-2 py-2">
                      {listing.featured ? "Yes" : "No"}
                    </td>
                    <td className="px-2 py-2">
                      {listing.publishedAt
                        ? formatListingIsoDate(listing.publishedAt)
                        : "Not published"}
                    </td>
                    <td className="px-2 py-2">
                      {freshness
                        ? formatListingIsoDate(freshness.lastConfirmedAt)
                        : "Not live"}
                    </td>
                    <td className="px-2 py-2 align-top">
                      {freshness ? (
                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getFreshnessPillClass(
                            freshness.isStale,
                          )}`}
                        >
                          {freshness.label}
                        </span>
                      ) : (
                        <span className="text-[color:var(--muted-foreground)]">
                          Not live
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-2">
                      R {formatNumberWithGrouping(listing.price)}
                    </td>
                    <td className="px-2 py-2">
                      <Link
                        href={`/admin/listings/${listing.id}`}
                        className="font-medium text-[color:var(--primary)]"
                      >
                        Edit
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
