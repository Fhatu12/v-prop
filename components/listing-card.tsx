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
  const categoryLabel =
    listing.category.charAt(0) + listing.category.slice(1).toLowerCase();

  return (
    <article
      className={`overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md ${uiCardClass}`}
    >
      <Link
        href={`/listing/${listing.id}`}
        className="block focus-visible:outline-none"
      >
        <div className="relative h-52 w-full">
          <Image
            src={firstImage}
            alt={listing.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover"
          />
        </div>
        <div className="space-y-2.5 p-4">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-[color:var(--accent)] bg-[color:var(--accent)] px-3 py-1 text-xs font-medium uppercase tracking-wide text-[color:var(--accent-foreground)]">
              {saleTypeLabel}
            </span>
            <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
              {categoryLabel}
            </span>
          </div>
          <p className="text-lg font-semibold text-[color:var(--foreground)]">
            {formatCurrency(listing.price)}
          </p>
          <h3 className="font-serif line-clamp-2 text-lg font-semibold text-[color:var(--foreground)]">
            {listing.title}
          </h3>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            {listing.bedrooms ?? "N/A"} beds | {listing.bathrooms ?? "N/A"}{" "}
            baths
          </p>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            {listing.location.town}, {listing.location.area}
          </p>
          <p className="text-sm font-medium text-[color:var(--foreground)]">
            {listing.propertyType}
          </p>
        </div>
      </Link>
    </article>
  );
}
