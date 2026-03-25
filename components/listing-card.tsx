import Image from "next/image";
import Link from "next/link";
import type { ListingCategory, Prisma, SaleType } from "@prisma/client";
import { uiCardClass } from "@/components/ui";
import { formatCurrency, getImageUrls, toDisplayImageUrl } from "@/lib/format";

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
    propertyType: string;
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
};

export function ListingCard({ listing }: ListingCardProps) {
  const imageUrls =
    listing.listingImages && listing.listingImages.length > 0
      ? listing.listingImages.map((image) => image.url)
      : getImageUrls(listing.images);
  const firstImage = toDisplayImageUrl(imageUrls[0], listing.category);
  const saleTypeLabel =
    listing.saleType === "FOR_SALE" ? "For Sale" : "To Rent";
  const categoryLabel = listing.category
    .split("_")
    .map((segment) => segment.charAt(0) + segment.slice(1).toLowerCase())
    .join(" ");
  const listedBy =
    listing.agent?.agencyName?.trim() || listing.agent?.name?.trim() || "";

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md ${uiCardClass}`}
    >
      <Link
        href={`/listing/${listing.id}`}
        className="flex h-full flex-col focus-visible:outline-none"
      >
        <div className="relative h-52 w-full overflow-hidden">
          <Image
            src={firstImage}
            alt={listing.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            <span className="rounded-full border border-[color:var(--accent)] bg-[color:var(--accent)] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[color:var(--accent-foreground)]">
              {saleTypeLabel}
            </span>
            <span className="rounded-full border border-white/60 bg-white/90 px-3 py-1 text-xs font-medium text-[color:var(--foreground)]">
              {categoryLabel}
            </span>
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-3 p-4">
          <p className="text-2xl font-bold tracking-tight text-[color:var(--foreground)]">
            {formatCurrency(listing.price)}
          </p>
          <h3 className="font-serif line-clamp-2 text-xl font-semibold text-[color:var(--foreground)]">
            {listing.title}
          </h3>
          <p className="text-sm font-medium text-[color:var(--muted-foreground)]">
            {listing.location.town}, {listing.location.area}
          </p>
          <div className="flex flex-wrap gap-2">
            {listing.bedrooms !== null ? (
              <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-2.5 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
                {listing.bedrooms} bed{listing.bedrooms === 1 ? "" : "s"}
              </span>
            ) : null}
            {listing.bathrooms !== null ? (
              <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-2.5 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
                {listing.bathrooms} bath{listing.bathrooms === 1 ? "" : "s"}
              </span>
            ) : null}
            <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-2.5 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
              {listing.propertyType}
            </span>
          </div>
          {listedBy ? (
            <p className="line-clamp-1 text-xs text-[color:var(--muted-foreground)]">
              Listed by {listedBy}
            </p>
          ) : null}
          <div className="mt-auto flex items-center justify-between border-t border-[color:var(--border)] pt-3">
            <span className="text-sm font-semibold text-[color:var(--primary)]">
              View listing
            </span>
            <span className="text-[color:var(--muted-foreground)] transition group-hover:translate-x-0.5 group-hover:text-[color:var(--primary)]">
              {">"}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
