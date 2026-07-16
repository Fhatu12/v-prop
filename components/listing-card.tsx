import Image from "next/image";
import Link from "next/link";
import type { ListingCategory, Prisma, SaleType } from "@prisma/client";
import { ListingFreshnessIndicator } from "@/components/listing-freshness-indicator";
import { uiCardClass } from "@/components/ui";
import { formatCurrency, getImageUrls, toDisplayImageUrl } from "@/lib/format";
import { getListingFreshnessState } from "@/lib/listing-freshness";
import { getVhembePropertyImageAlt } from "@/lib/vhembe-property-images";

type ListingCardProps = {
  listing: {
    id: string;
    title: string;
    images: Prisma.JsonValue | null;
    price: number;
    saleType: SaleType;
    category: ListingCategory;
    bedrooms: number | null;
    bathrooms: number | null;
    parking: number | null;
    propertyType: string;
    updatedAt: Date | string;
    publishedAt?: Date | string | null;
    location: {
      town: string;
      area: string;
    };
    agent?: {
      name?: string | null;
      agencyName?: string | null;
    } | null;
    listingImages?: Array<{
      url: string;
    }>;
  };
  variant?: "results" | "featured";
};

export function ListingCard({
  listing,
  variant = "results",
}: ListingCardProps) {
  const imageUrls =
    listing.listingImages && listing.listingImages.length > 0
      ? listing.listingImages.map((image) => image.url)
      : getImageUrls(listing.images);
  const firstImage = toDisplayImageUrl(imageUrls[0], listing.category);
  const firstImageIsSvg = firstImage.endsWith(".svg");
  const firstImageAlt = getVhembePropertyImageAlt(
    firstImage,
    `${listing.propertyType} listing in ${listing.location.town}, ${listing.location.area}`,
  );
  const saleTypeLabel =
    listing.saleType === "FOR_SALE" ? "For Sale" : "To Rent";
  const categoryLabel = listing.category
    .split("_")
    .map((segment) => segment.charAt(0) + segment.slice(1).toLowerCase())
    .join(" ");
  const listedBy =
    listing.agent?.agencyName?.trim() || listing.agent?.name?.trim() || "";
  const freshness = getListingFreshnessState({
    updatedAt: listing.updatedAt,
    publishedAt: listing.publishedAt,
  });
  const reference = listing.id.slice(0, 8).toUpperCase();
  const imageHeightClass =
    variant === "featured" ? "h-64 sm:h-72" : "h-60 sm:h-64";

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-[0_24px_56px_-34px_rgba(28,42,46,0.5)] ${uiCardClass}`}
    >
      <Link
        href={`/listing/${listing.id}`}
        className="flex h-full flex-col focus-visible:outline-none"
      >
        <div className={`relative w-full overflow-hidden ${imageHeightClass}`}>
          <Image
            src={firstImage}
            alt={firstImageAlt}
            fill
            unoptimized={firstImageIsSvg}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            <span className="rounded-full border border-[color:var(--accent)] bg-[color:var(--accent)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--accent-foreground)]">
              {saleTypeLabel}
            </span>
            <span className="rounded-full border border-white/60 bg-white/90 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[color:var(--foreground)]">
              {categoryLabel}
            </span>
          </div>
          <span className="absolute bottom-4 right-4 rounded-full border border-white/60 bg-white/90 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[color:var(--foreground)]">
            Ref {reference}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-4 p-5">
          <div className="space-y-1">
            <p className="text-2xl font-bold tracking-tight text-[color:var(--foreground)]">
              {formatCurrency(listing.price)}
            </p>
            <p className="text-sm font-medium text-[color:var(--muted-foreground)]">
              {listing.location.town}, {listing.location.area}
            </p>
          </div>
          <h3 className="font-serif line-clamp-2 text-xl font-semibold text-[color:var(--foreground)]">
            {listing.title}
          </h3>
          <div className="flex flex-wrap gap-2">
            {listing.bedrooms !== null ? (
              <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
                {listing.bedrooms} bed{listing.bedrooms === 1 ? "" : "s"}
              </span>
            ) : null}
            {listing.bathrooms !== null ? (
              <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
                {listing.bathrooms} bath{listing.bathrooms === 1 ? "" : "s"}
              </span>
            ) : null}
            {listing.parking !== null ? (
              <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
                {listing.parking} park{listing.parking === 1 ? "" : "s"}
              </span>
            ) : null}
            <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
              {listing.propertyType}
            </span>
          </div>
          {listedBy ? (
            <p className="line-clamp-1 text-sm text-[color:var(--muted-foreground)]">
              Listed by {listedBy}
            </p>
          ) : null}
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-[color:var(--border)] pt-4">
            <ListingFreshnessIndicator isStale={freshness.isStale} />
            <span className="text-sm font-semibold text-[color:var(--primary)]">
              View details
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
