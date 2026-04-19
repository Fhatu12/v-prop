import type { Metadata } from "next";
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
import {
  formatListingIsoDate,
  getListingFreshnessState,
} from "@/lib/listing-freshness";
import { buildPublicLiveListingWhere } from "@/lib/listings";
import { prisma } from "@/lib/prisma";

type PageProps = {
  params: Promise<{ id: string }> | { id: string };
};

async function getListingDetails(id: string) {
  return prisma.listing.findFirst({
    where: buildPublicLiveListingWhere({
      id,
    }),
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
  const listing = await prisma.listing.findFirst({
    where: buildPublicLiveListingWhere({
      id,
    }),
    select: {
      title: true,
      description: true,
      saleType: true,
      price: true,
      propertyType: true,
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

  const saleTypeLabel =
    listing.saleType === "FOR_SALE" ? "For Sale" : "To Rent";

  return {
    title: `${listing.title} | v-property`,
    description: `${saleTypeLabel} ${listing.propertyType} in ${listing.location.town}, ${listing.location.area} for ${formatCurrency(listing.price)}.`,
  };
}

function formatCategoryLabel(category: string): string {
  return category
    .split("_")
    .map((segment) => segment.charAt(0) + segment.slice(1).toLowerCase())
    .join(" ");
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
  const backHref = listing.saleType === "FOR_SALE" ? "/for-sale" : "/to-rent";
  const safePhone = listing.agent?.phone?.replace(/\s+/g, "") ?? "";
  const categoryLabel = formatCategoryLabel(listing.category);
  const freshness = getListingFreshnessState({
    updatedAt: listing.updatedAt,
    publishedAt: listing.publishedAt,
  });
  const freshnessPillClass = freshness.isStale
    ? "border-amber-500/40 bg-amber-500/10 text-amber-700"
    : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700";
  const locationSummary = [
    listing.location.localMunicipality,
    listing.location.town,
    listing.location.area,
    listing.location.subArea,
  ]
    .filter((part) => Boolean(part && part.trim()))
    .join(", ");
  const mapHref =
    typeof listing.lat === "number" && typeof listing.lng === "number"
      ? `https://www.openstreetmap.org/?mlat=${listing.lat}&mlon=${listing.lng}#map=15/${listing.lat}/${listing.lng}`
      : null;
  const quickFacts = [
    { label: "Bedrooms", value: listing.bedrooms ?? "N/A" },
    { label: "Bathrooms", value: listing.bathrooms ?? "N/A" },
    { label: "Parking", value: listing.parking ?? "N/A" },
    { label: "Property type", value: listing.propertyType },
  ];
  const detailFacts = [
    { label: "Sale type", value: saleTypeLabel },
    { label: "Category", value: categoryLabel },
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
      label: "Published",
      value: listing.publishedAt
        ? formatListingIsoDate(listing.publishedAt)
        : "N/A",
    },
    {
      label: "Last confirmed",
      value: formatListingIsoDate(freshness.lastConfirmedAt),
    },
    { label: "Reference", value: listing.id.slice(0, 8).toUpperCase() },
  ];

  return (
    <main className="space-y-6">
      <section className="space-y-4">
        <ListingGallery images={galleryImages} />

        <section className={`space-y-4 ${uiSectionCardClass}`}>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-[color:var(--accent)] bg-[color:var(--accent)] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[color:var(--accent-foreground)]">
              {saleTypeLabel}
            </span>
            <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
              {categoryLabel}
            </span>
          </div>
          <p className="text-3xl font-bold tracking-tight text-[color:var(--foreground)] sm:text-4xl">
            {formatCurrency(listing.price)}
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[color:var(--foreground)]">
            {listing.title}
          </h1>
          <p className="text-sm font-medium text-[color:var(--muted-foreground)]">
            {locationSummary}
          </p>
          <div className="flex flex-wrap gap-2">
            {quickFacts.map((fact) => (
              <span
                key={fact.label}
                className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs font-medium text-[color:var(--muted-foreground)]"
              >
                {fact.label}: {fact.value}
              </span>
            ))}
          </div>
        </section>
      </section>

      <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <article className={`space-y-3 ${uiSectionCardClass}`}>
            <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
              Overview
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[color:var(--foreground)]">
              {listing.description}
            </p>
          </article>

          <article className={`space-y-3 ${uiSectionCardClass}`}>
            <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
              Property details
            </h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {detailFacts.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-xl border border-[color:var(--border)] bg-[color:var(--muted)] p-3"
                >
                  <dt className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
                    {fact.label}
                  </dt>
                  <dd className="mt-1 font-medium text-[color:var(--foreground)]">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          </article>

          <article className={`space-y-3 ${uiSectionCardClass}`}>
            <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
              Location
            </h2>
            <p className="text-sm text-[color:var(--foreground)]">
              {locationSummary}
            </p>
            <p className="text-sm text-[color:var(--muted-foreground)]">
              Address: {listing.addressText}
            </p>
            {mapHref ? (
              <a
                href={mapHref}
                target="_blank"
                rel="noopener noreferrer"
                className={uiButtonSecondaryClass}
              >
                View on map
              </a>
            ) : (
              <p className="text-sm text-[color:var(--muted-foreground)]">
                Map coordinates not available for this listing.
              </p>
            )}
          </article>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className={`space-y-3 ${uiSectionCardClass}`}>
            <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
              Listing status
            </h2>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Live on v-property
              </span>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${freshnessPillClass}`}
              >
                {freshness.label}
              </span>
            </div>
            <p className="text-sm text-[color:var(--foreground)]">
              {freshness.helperText}
            </p>
            <p className="text-xs text-[color:var(--muted-foreground)]">
              v-property lists and forwards enquiries only. It does not
              negotiate, represent either side, or handle deposits, rent, or
              other transaction money.
            </p>
            <p className="text-xs text-[color:var(--muted-foreground)]">
              Last confirmed {formatListingIsoDate(freshness.lastConfirmedAt)}
            </p>
          </section>

          <section className={`space-y-4 ${uiSectionCardClass}`}>
            <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
              Listing contact
            </h2>
            {listing.agent ? (
              <div className="space-y-2">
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
              </div>
            ) : (
              <p className="text-sm text-[color:var(--muted-foreground)]">
                Listing contact details are not available for this listing yet.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {listing.agent?.phone ? (
                <a href={`tel:${safePhone}`} className={uiButtonPrimaryClass}>
                  Call
                </a>
              ) : (
                <span className="rounded-md border border-[color:var(--border)] px-3 py-2 text-xs text-[color:var(--muted-foreground)]">
                  Call unavailable
                </span>
              )}
              {listing.agent?.email ? (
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
              <a href="#enquire" className={uiButtonSecondaryClass}>
                Send an enquiry
              </a>
            </div>
            <p className="text-xs text-[color:var(--muted-foreground)]">
              Enquiries submitted through v-property are forwarded to the
              relevant listing practitioner or responsible contact for this
              listing.
            </p>
            <p className="text-xs text-[color:var(--muted-foreground)]">
              Listing reference: {listing.id.slice(0, 8).toUpperCase()}
            </p>
          </section>
          <div id="enquire" className="space-y-2">
            <p className="text-xs text-[color:var(--muted-foreground)]">
              Portal notice: v-property is a listing and enquiry-forwarding
              platform. It does not negotiate or conclude transactions on
              behalf of users.
            </p>
            <LeadEnquiryForm
              listingId={listing.id}
              title="Send an enquiry"
              intro="Use this form to send an enquiry about the listing. v-property forwards it to the relevant listing practitioner or responsible contact and does not negotiate or conclude transactions on behalf of users."
            />
          </div>
        </aside>
      </section>

      <Link href={backHref} className={uiButtonSecondaryClass}>
        Back to results
      </Link>
    </main>
  );
}
