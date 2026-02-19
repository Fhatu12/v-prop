import type { Metadata } from "next";
import { ListingStatus } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeadEnquiryForm } from "@/components/lead-enquiry-form";
import { ListingGallery } from "@/components/listing-gallery";
import {
  uiButtonPrimaryClass,
  uiButtonSecondaryClass,
  uiSectionCardClass,
} from "@/components/ui";
import { formatCurrency, getImageUrls, toDisplayImageUrl } from "@/lib/format";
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
      listingImages: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      },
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

  const rawImageUrls =
    listing.listingImages.length > 0
      ? listing.listingImages.map((image) => image.url)
      : getImageUrls(listing.images);
  const imageUrls = rawImageUrls.map((imageUrl) =>
    toDisplayImageUrl(imageUrl, listing.category),
  );
  const galleryFallbackImage = toDisplayImageUrl(null, listing.category);
  const gallery = imageUrls.length > 0 ? imageUrls : [galleryFallbackImage];
  const galleryImages = gallery.map((imageUrl, index) => ({
    src: imageUrl,
    alt: `${listing.title} photo ${index + 1}`,
  }));
  const saleTypeLabel =
    listing.saleType === "FOR_SALE" ? "For Sale" : "To Rent";
  const safePhone = listing.agent?.phone?.replace(/\s+/g, "") ?? "";
  const mapHref =
    typeof listing.lat === "number" && typeof listing.lng === "number"
      ? `https://www.openstreetmap.org/?mlat=${listing.lat}&mlon=${listing.lng}#map=15/${listing.lat}/${listing.lng}`
      : null;
  const keyFacts = [
    { label: "Price", value: formatCurrency(listing.price) },
    { label: "Sale type", value: saleTypeLabel },
    { label: "Property type", value: listing.propertyType },
    { label: "Bedrooms", value: listing.bedrooms ?? "N/A" },
    { label: "Bathrooms", value: listing.bathrooms ?? "N/A" },
    { label: "Parking", value: listing.parking ?? "N/A" },
    {
      label: "Erf size",
      value: listing.erfSize ? `${listing.erfSize} sqm` : "N/A",
    },
    {
      label: "Floor size",
      value: listing.floorSize ? `${listing.floorSize} sqm` : "N/A",
    },
    {
      label: "Area",
      value: `${listing.location.town}, ${listing.location.area}`,
    },
  ];

  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full border border-[color:var(--accent)] bg-[color:var(--accent)] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[color:var(--accent-foreground)]">
            {saleTypeLabel}
          </span>
          <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
            {listing.category.replaceAll("_", " ")}
          </span>
        </div>
        <h1 className="font-serif mt-1 text-3xl font-semibold text-[color:var(--foreground)]">
          {listing.title}
        </h1>
        <p className="mt-2 text-3xl font-bold text-[color:var(--foreground)]">
          {formatCurrency(listing.price)}
        </p>
        <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
          {listing.location.town}, {listing.location.area} |{" "}
          {listing.propertyType}
        </p>
      </section>

      <ListingGallery images={galleryImages} />

      <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <article className={`space-y-4 ${uiSectionCardClass}`}>
          <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
            Key facts
          </h2>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {keyFacts.map((fact) => (
              <li
                key={fact.label}
                className="rounded-xl border border-[color:var(--border)] bg-[color:var(--muted)] p-3"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
                  {fact.label}
                </p>
                <p className="mt-1 text-sm font-medium text-[color:var(--foreground)]">
                  {fact.value}
                </p>
              </li>
            ))}
          </ul>
          <p className="text-sm leading-relaxed text-[color:var(--foreground)]">
            {listing.description}
          </p>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            Address: {listing.addressText}
          </p>
          {mapHref ? (
            <a
              href={mapHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex text-sm font-medium text-[color:var(--primary)] underline"
            >
              View on map
            </a>
          ) : (
            <p className="text-sm text-[color:var(--muted-foreground)]">
              Map coordinates not available for this listing.
            </p>
          )}
        </article>

        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <aside className={uiSectionCardClass}>
            <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
              Agent
            </h2>
            {listing.agent ? (
              <div className="mt-3 space-y-2">
                <p className="text-sm font-medium text-[color:var(--primary)]">
                  {listing.agent.agencyName}
                </p>
                <p className="text-sm text-[color:var(--foreground)]">
                  {listing.agent.name}
                </p>
                <p className="text-sm text-[color:var(--foreground)]">
                  {listing.agent.phone}
                </p>
                <p className="text-sm text-[color:var(--foreground)]">
                  {listing.agent.email}
                </p>
                <div className="flex gap-2 pt-2">
                  {listing.agent.phone ? (
                    <a
                      href={`tel:${safePhone}`}
                      className={uiButtonPrimaryClass}
                    >
                      Call
                    </a>
                  ) : (
                    <span className="rounded-md border border-[color:var(--border)] px-3 py-2 text-xs text-[color:var(--muted-foreground)]">
                      Call unavailable
                    </span>
                  )}
                  {listing.agent.email ? (
                    <a
                      href={`mailto:${listing.agent.email}`}
                      className={uiButtonSecondaryClass}
                    >
                      Email
                    </a>
                  ) : (
                    <span className="rounded-md border border-[color:var(--border)] px-3 py-2 text-xs text-[color:var(--muted-foreground)]">
                      Email unavailable
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-[color:var(--muted-foreground)]">
                Agent details are not available for this listing yet.
              </p>
            )}
          </aside>
          <LeadEnquiryForm listingId={listing.id} />
        </div>
      </section>

      <Link href="/for-sale" className={uiButtonSecondaryClass}>
        Back to listings
      </Link>
    </main>
  );
}
