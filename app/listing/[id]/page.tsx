import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingFreshnessIndicator } from "@/components/listing-freshness-indicator";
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
import { getVhembePropertyImageAlt } from "@/lib/vhembe-property-images";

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
  const listingData = listing;

  const rawImageUrls =
    listingData.listingImages.length > 0
      ? listingData.listingImages.map((image) => image.url)
      : getImageUrls(listingData.images);
  const imageUrls = rawImageUrls.map((imageUrl) =>
    toDisplayImageUrl(imageUrl, listingData.category),
  );
  const galleryFallbackImage = toDisplayImageUrl(null, listingData.category);
  const gallery = imageUrls.length > 0 ? imageUrls : [galleryFallbackImage];
  const galleryImages = gallery.map((imageUrl, index) => ({
    src: imageUrl,
    alt: getVhembePropertyImageAlt(
      imageUrl,
      `${listingData.propertyType} listing photo ${index + 1}`,
    ),
  }));
  const saleTypeLabel =
    listingData.saleType === "FOR_SALE" ? "For Sale" : "To Rent";
  const backHref =
    listingData.saleType === "FOR_SALE" ? "/for-sale" : "/to-rent";
  const safePhone = listingData.agent?.phone?.replace(/\s+/g, "") ?? "";
  const categoryLabel = formatCategoryLabel(listingData.category);
  const freshness = getListingFreshnessState({
    updatedAt: listingData.updatedAt,
    publishedAt: listingData.publishedAt,
  });
  const locationSummary = [
    listingData.location.localMunicipality,
    listingData.location.town,
    listingData.location.area,
    listingData.location.subArea,
  ]
    .filter((part) => Boolean(part && part.trim()))
    .join(", ");
  const mapHref =
    typeof listingData.lat === "number" && typeof listingData.lng === "number"
      ? `https://www.openstreetmap.org/?mlat=${listingData.lat}&mlon=${listingData.lng}#map=15/${listingData.lat}/${listingData.lng}`
      : null;
  const quickFacts = [
    { label: "Bedrooms", value: listingData.bedrooms ?? "N/A" },
    { label: "Bathrooms", value: listingData.bathrooms ?? "N/A" },
    { label: "Parking", value: listingData.parking ?? "N/A" },
    { label: "Property type", value: listingData.propertyType },
  ];
  const detailFacts = [
    { label: "Sale type", value: saleTypeLabel },
    { label: "Category", value: categoryLabel },
    { label: "Bedrooms", value: listingData.bedrooms ?? "N/A" },
    { label: "Bathrooms", value: listingData.bathrooms ?? "N/A" },
    { label: "Parking", value: listingData.parking ?? "N/A" },
    {
      label: "Erf size",
      value: listingData.erfSize ? `${listingData.erfSize} sqm` : "N/A",
    },
    {
      label: "Floor size",
      value: listingData.floorSize ? `${listingData.floorSize} sqm` : "N/A",
    },
    {
      label: "Published",
      value: listingData.publishedAt
        ? formatListingIsoDate(listingData.publishedAt)
        : "N/A",
    },
    {
      label: "Last confirmed",
      value: formatListingIsoDate(freshness.lastConfirmedAt),
    },
    { label: "Reference", value: listingData.id.slice(0, 8).toUpperCase() },
  ];
  const listingReference = listingData.id.slice(0, 8).toUpperCase();

  function renderEnquiryPanel() {
    return (
      <section className={`space-y-5 ${uiSectionCardClass}`}>
        <div className="space-y-3 border-b border-[color:var(--border)] pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted-foreground)]">
            Listing trust
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-emerald-700/20 bg-emerald-600/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800">
              Live on v-property
            </span>
            <ListingFreshnessIndicator
              isStale={freshness.isStale}
              text={freshness.label}
              variant="pill"
            />
          </div>
          <p className="text-sm text-[color:var(--foreground)]">
            {freshness.helperText}
          </p>
          <p className="text-xs text-[color:var(--muted-foreground)]">
            Last confirmed {formatListingIsoDate(freshness.lastConfirmedAt)}
          </p>
        </div>

        <div className="space-y-3 border-b border-[color:var(--border)] pb-5">
          <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
            Enquire about this property
          </h2>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            v-property forwards enquiries to the relevant listing practitioner
            or responsible contact and does not negotiate or conclude
            transactions on behalf of users.
          </p>
          {listingData.agent ? (
            <div className="space-y-2 rounded-2xl border border-[color:var(--border)] bg-[color:var(--muted)] px-4 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
                Listing contact
              </p>
              {listingData.agent.agencyName ? (
                <p className="text-sm font-medium text-[color:var(--primary)]">
                  {listingData.agent.agencyName}
                </p>
              ) : null}
              <p className="text-sm text-[color:var(--foreground)]">
                {listingData.agent.name}
              </p>
              <p className="text-sm text-[color:var(--foreground)]">
                {listingData.agent.phone}
              </p>
              <p className="text-sm text-[color:var(--foreground)]">
                {listingData.agent.email}
              </p>
            </div>
          ) : (
            <p className="text-sm text-[color:var(--muted-foreground)]">
              Listing contact details are not available for this listing yet.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <a href="#enquire" className={uiButtonPrimaryClass}>
              Send enquiry
            </a>
            {listingData.agent?.phone ? (
              <a href={`tel:${safePhone}`} className={uiButtonSecondaryClass}>
                Call
              </a>
            ) : (
              <span className="rounded-2xl border border-[color:var(--border)] px-4 py-2.5 text-xs text-[color:var(--muted-foreground)]">
                Call unavailable
              </span>
            )}
            {listingData.agent?.email ? (
              <a
                href={`mailto:${listingData.agent.email}`}
                className={uiButtonSecondaryClass}
              >
                Email
              </a>
            ) : (
              <span className="rounded-2xl border border-[color:var(--border)] px-4 py-2.5 text-xs text-[color:var(--muted-foreground)]">
                Email unavailable
              </span>
            )}
          </div>
          <p className="text-xs text-[color:var(--muted-foreground)]">
            Listing reference: {listingReference}
          </p>
        </div>

        <div id="enquire" className="scroll-mt-24">
          <LeadEnquiryForm
            listingId={listingData.id}
            title="Send an enquiry"
            intro="Use this form to send an enquiry about the listing. v-property forwards it to the relevant listing practitioner or responsible contact."
            surface="plain"
          />
          <p className="mt-3 text-xs text-[color:var(--muted-foreground)]">
            Portal notice: v-property is a listing and enquiry-forwarding
            platform. It does not negotiate, represent either side, or handle
            deposits, rent, or other transaction money.
          </p>
        </div>
      </section>
    );
  }

  return (
    <main className="space-y-6 pb-24 lg:pb-0">
      <Link href={backHref} className={uiButtonSecondaryClass}>
        Back to results
      </Link>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
        <div className="min-w-0 space-y-6 xl:col-start-1">
          <ListingGallery images={galleryImages} />
          <p className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--muted)] px-4 py-3 text-xs text-[color:var(--muted-foreground)]">
            Preview listings and images are synthetic demonstration content.
          </p>

          <section className={`space-y-4 ${uiSectionCardClass}`}>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted-foreground)]">
              Property overview
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-[color:var(--accent)] bg-[color:var(--accent)] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[color:var(--accent-foreground)]">
                {saleTypeLabel}
              </span>
              <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
                {categoryLabel}
              </span>
            </div>
            <p className="text-3xl font-bold tracking-tight text-[color:var(--foreground)] sm:text-4xl">
              {formatCurrency(listingData.price)}
            </p>
            <h1 className="font-serif text-3xl font-semibold text-[color:var(--foreground)]">
              {listingData.title}
            </h1>
            <p className="text-sm font-medium text-[color:var(--muted-foreground)]">
              {locationSummary}
            </p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {quickFacts.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--muted)] px-4 py-3"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
                    {fact.label}
                  </p>
                  <p className="mt-1 text-sm font-medium text-[color:var(--foreground)]">
                    {fact.value}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="min-w-0 xl:sticky xl:top-24 xl:col-start-2 xl:row-span-2">
          {renderEnquiryPanel()}
        </aside>

        <div className="min-w-0 space-y-6 xl:col-start-1">
          <article className={`space-y-3 ${uiSectionCardClass}`}>
            <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
              Overview
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[color:var(--foreground)]">
              {listingData.description}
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
                  className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--muted)] p-3"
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
              Address: {listingData.addressText}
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
      </section>

      <section className="fixed inset-x-0 bottom-0 z-20 border-t border-[color:var(--border)] bg-[color:var(--card)]/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl gap-2">
          <a href="#enquire" className={`${uiButtonPrimaryClass} flex-1`}>
            Enquire
          </a>
          {listingData.agent?.phone ? (
            <a
              href={`tel:${safePhone}`}
              className={`${uiButtonSecondaryClass} flex-1`}
            >
              Call
            </a>
          ) : null}
        </div>
      </section>
    </main>
  );
}
