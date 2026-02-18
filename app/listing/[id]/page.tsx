import type { Metadata } from "next";
import { ListingStatus } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeadEnquiryForm } from "@/components/lead-enquiry-form";
import {
  formatCurrency,
  getImageUrls,
  localPlaceholderImagePath,
  toDisplayImageUrl,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";

type PageProps = {
  params: Promise<{ id: string }> | { id: string };
};

async function getListingDetails(id: string) {
  return prisma.listing.findFirst({
    where: {
      id,
      status: ListingStatus.ACTIVE,
      publishedAt: {
        not: null,
      },
    },
    include: {
      location: true,
      agent: true,
    },
  });
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const listing = await prisma.listing.findUnique({
    where: { id },
    select: {
      title: true,
      description: true,
      saleType: true,
      price: true,
      propertyType: true,
      status: true,
      publishedAt: true,
      location: {
        select: {
          town: true,
          area: true,
        },
      },
    },
  });

  if (!listing) {
    return {
      title: "Listing | v-property",
      description: "View property listing details on v-property.",
    };
  }

  if (listing.status !== ListingStatus.ACTIVE || !listing.publishedAt) {
    return {
      title: "Listing | v-property",
      description: "View property listing details on v-property.",
    };
  }

  const saleTypeLabel =
    listing.saleType === "FOR_SALE" ? "For Sale" : "To Rent";

  return {
    title: `${listing.title} | v-property`,
    description: `${saleTypeLabel} ${listing.propertyType} in ${listing.location.town}, ${listing.location.area} for ${formatCurrency(listing.price)}.`,
  };
}

export default async function ListingDetailsPage({ params }: PageProps) {
  const { id } = await params;
  const listing = await getListingDetails(id);

  if (!listing) {
    notFound();
  }

  const imageUrls = getImageUrls(listing.images).map((imageUrl) =>
    toDisplayImageUrl(imageUrl),
  );
  const gallery =
    imageUrls.length > 0 ? imageUrls : [localPlaceholderImagePath];
  const primaryImage = toDisplayImageUrl(gallery[0]);
  const thumbnails = gallery
    .slice(1, 7)
    .map((imageUrl) => toDisplayImageUrl(imageUrl));
  const saleTypeLabel =
    listing.saleType === "FOR_SALE" ? "For Sale" : "To Rent";
  const safePhone = listing.agent?.phone?.replace(/\s+/g, "") ?? "";
  const mapHref =
    typeof listing.lat === "number" && typeof listing.lng === "number"
      ? `https://www.openstreetmap.org/?mlat=${listing.lat}&mlon=${listing.lng}#map=15/${listing.lat}/${listing.lng}`
      : null;

  return (
    <main className="space-y-6">
      <section className="rounded-xl border border-[var(--border)] bg-white p-5">
        <p className="text-sm font-medium text-[var(--brand)]">
          {saleTypeLabel} | {listing.category.replace("_", " ")}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">
          {listing.title}
        </h1>
        <p className="mt-2 text-3xl font-bold text-slate-900">
          {formatCurrency(listing.price)}
        </p>
        <p className="mt-2 text-sm text-slate-600">
          {listing.location.town}, {listing.location.area} |{" "}
          {listing.propertyType}
        </p>
      </section>

      <section className="space-y-3">
        <div className="relative h-72 overflow-hidden rounded-xl border border-[var(--border)] bg-white sm:h-[420px]">
          <Image
            src={primaryImage}
            alt={`${listing.title} primary image`}
            fill
            sizes="100vw"
            className="object-cover"
          />
        </div>

        {thumbnails.length > 0 && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {thumbnails.map((imageUrl, index) => (
              <div
                key={`${imageUrl}-${index}`}
                className="relative h-20 overflow-hidden rounded-md border border-[var(--border)] bg-white"
              >
                <Image
                  src={imageUrl}
                  alt={`${listing.title} thumbnail ${index + 1}`}
                  fill
                  sizes="200px"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <article className="space-y-4 rounded-xl border border-[var(--border)] bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-900">Key facts</h2>
          <ul className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
            <li>Price: {formatCurrency(listing.price)}</li>
            <li>Sale type: {saleTypeLabel}</li>
            <li>Property type: {listing.propertyType}</li>
            <li>Bedrooms: {listing.bedrooms ?? "N/A"}</li>
            <li>Bathrooms: {listing.bathrooms ?? "N/A"}</li>
            <li>Parking: {listing.parking ?? "N/A"}</li>
            <li>
              Erf size: {listing.erfSize ? `${listing.erfSize} sqm` : "N/A"}
            </li>
            <li>
              Floor size:{" "}
              {listing.floorSize ? `${listing.floorSize} sqm` : "N/A"}
            </li>
            <li>
              Area: {listing.location.town}, {listing.location.area}
            </li>
          </ul>
          <p className="text-sm leading-6 text-slate-700">
            {listing.description}
          </p>
          <p className="text-sm text-slate-600">
            Address: {listing.addressText}
          </p>
          {mapHref ? (
            <a
              href={mapHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex text-sm font-medium text-[var(--brand)] underline"
            >
              View on map
            </a>
          ) : (
            <p className="text-sm text-slate-500">
              Map coordinates not available for this listing.
            </p>
          )}
        </article>

        <div className="space-y-4">
          <aside className="rounded-xl border border-[var(--border)] bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">Agent</h2>
            {listing.agent ? (
              <div className="mt-3 space-y-2">
                <p className="text-sm font-medium text-[var(--brand)]">
                  {listing.agent.agencyName}
                </p>
                <p className="text-sm text-slate-700">{listing.agent.name}</p>
                <p className="text-sm text-slate-700">{listing.agent.phone}</p>
                <p className="text-sm text-slate-700">{listing.agent.email}</p>
                <div className="flex gap-2 pt-2">
                  {listing.agent.phone ? (
                    <a
                      href={`tel:${safePhone}`}
                      className="rounded-md bg-[var(--brand)] px-3 py-2 text-xs font-semibold text-white"
                    >
                      Call
                    </a>
                  ) : (
                    <span className="rounded-md border border-slate-200 px-3 py-2 text-xs text-slate-400">
                      Call unavailable
                    </span>
                  )}
                  {listing.agent.email ? (
                    <a
                      href={`mailto:${listing.agent.email}`}
                      className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                    >
                      Email
                    </a>
                  ) : (
                    <span className="rounded-md border border-slate-200 px-3 py-2 text-xs text-slate-400">
                      Email unavailable
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-600">
                Agent details are not available for this listing yet.
              </p>
            )}
          </aside>
          <LeadEnquiryForm listingId={listing.id} />
        </div>
      </section>

      <Link
        href="/for-sale"
        className="inline-flex rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
      >
        Back to listings
      </Link>
    </main>
  );
}
