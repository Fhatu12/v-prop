import Image from "next/image";
import Link from "next/link";
import { formatCurrency, getImageUrls, toDisplayImageUrl } from "@/lib/format";
import type { ListingWithRelations } from "@/lib/listings";

type ListingCardProps = {
  listing: ListingWithRelations;
};

export function ListingCard({ listing }: ListingCardProps) {
  const imageUrls = getImageUrls(listing.images);
  const firstImage = toDisplayImageUrl(imageUrls[0]);

  return (
    <article className="overflow-hidden rounded-xl border border-[var(--border)] bg-white shadow-sm">
      <Link href={`/listing/${listing.id}`} className="block">
        <div className="relative h-52 w-full">
          <Image
            src={firstImage}
            alt={listing.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover"
          />
        </div>
        <div className="space-y-2 p-4">
          <p className="text-lg font-semibold text-slate-900">
            {formatCurrency(listing.price)}
          </p>
          <h3 className="line-clamp-2 text-base font-semibold text-slate-800">
            {listing.title}
          </h3>
          <p className="text-sm text-slate-600">
            {listing.bedrooms ?? "N/A"} beds | {listing.bathrooms ?? "N/A"}{" "}
            baths
          </p>
          <p className="text-sm text-slate-600">
            {listing.location.town}, {listing.location.area}
          </p>
          <p className="text-sm font-medium text-slate-700">
            {listing.propertyType}
          </p>
        </div>
      </Link>
    </article>
  );
}
