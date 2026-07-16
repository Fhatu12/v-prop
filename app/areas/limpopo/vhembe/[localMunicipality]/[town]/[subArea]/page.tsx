import type { Metadata } from "next";
import { SaleType } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingCard } from "@/components/listing-card";
import { SectionCarousel } from "@/components/section-carousel";
import {
  uiButtonPrimaryClass,
  uiButtonSecondaryClass,
  uiCardClass,
  uiSectionCardClass,
} from "@/components/ui";
import {
  buildPublicLiveListingWhere,
  resolveVhembeSubAreaBySlugs,
} from "@/lib/listings";
import { prisma } from "@/lib/prisma";
import { areasImages } from "@/lib/section-images";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

type PageProps = {
  params:
    | Promise<{ localMunicipality: string; town: string; subArea: string }>
    | { localMunicipality: string; town: string; subArea: string };
};

function formatLocalMunicipalityLabel(localMunicipality: string): string {
  if (localMunicipality.includes(" ")) {
    return localMunicipality;
  }

  return localMunicipality
    .split("-")
    .filter(Boolean)
    .map(
      (segment) =>
        segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase(),
    )
    .join(" ");
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { localMunicipality, town, subArea } = await params;
  const subAreaEntry = await resolveVhembeSubAreaBySlugs(
    localMunicipality,
    town,
    subArea,
  );

  if (!subAreaEntry) {
    return {
      title: "Sub-area | v-property",
      description: "Browse sub-area level property directories in Vhembe.",
      alternates: {
        canonical: `${siteUrl}/areas/limpopo/vhembe/${localMunicipality}/${town}/${subArea}`,
      },
    };
  }

  return {
    title: `${subAreaEntry.subArea} Area Directory | v-property`,
    description: `Explore listing counts and newest stock in ${subAreaEntry.subArea}, ${subAreaEntry.town}.`,
    alternates: {
      canonical: `${siteUrl}/areas/limpopo/vhembe/${subAreaEntry.localMunicipalitySlug}/${subAreaEntry.townSlug}/${subAreaEntry.subAreaSlug}`,
    },
  };
}

export default async function MunicipalityTownSubAreaPage({
  params,
}: PageProps) {
  const { localMunicipality, town, subArea } = await params;
  const subAreaEntry = await resolveVhembeSubAreaBySlugs(
    localMunicipality,
    town,
    subArea,
  );

  if (!subAreaEntry) {
    notFound();
  }

  const whereBase = buildPublicLiveListingWhere({
    location: {
      is: {
        province: "Limpopo",
        district: "Vhembe",
        localMunicipality: subAreaEntry.localMunicipality,
        town: subAreaEntry.town,
        subArea: subAreaEntry.subArea,
      },
    },
  });

  const [forSaleCount, toRentCount, newestListings] = await Promise.all([
    prisma.listing.count({
      where: {
        ...whereBase,
        saleType: SaleType.FOR_SALE,
      },
    }),
    prisma.listing.count({
      where: {
        ...whereBase,
        saleType: SaleType.TO_RENT,
      },
    }),
    prisma.listing.findMany({
      where: whereBase,
      include: {
        location: true,
        agent: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 6,
    }),
  ]);

  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
          Limpopo - Vhembe -{" "}
          {formatLocalMunicipalityLabel(subAreaEntry.localMunicipality)} -{" "}
          {subAreaEntry.town} - {subAreaEntry.subArea}
        </h1>
        <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
          Listing directory overview and newest published stock.
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
            {forSaleCount} for sale
          </span>
          <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs font-medium text-[color:var(--muted-foreground)]">
            {toRentCount} to rent
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/for-sale/limpopo/vhembe/${subAreaEntry.localMunicipalitySlug}/${subAreaEntry.townSlug}/${subAreaEntry.subAreaSlug}`}
            className={uiButtonPrimaryClass}
          >
            Browse for sale
          </Link>
          <Link
            href={`/to-rent/limpopo/vhembe/${subAreaEntry.localMunicipalitySlug}/${subAreaEntry.townSlug}/${subAreaEntry.subAreaSlug}`}
            className={uiButtonSecondaryClass}
          >
            Browse to rent
          </Link>
          <Link
            href={`/areas/limpopo/vhembe/${subAreaEntry.localMunicipalitySlug}/${subAreaEntry.townSlug}`}
            className={uiButtonSecondaryClass}
          >
            Back to town
          </Link>
        </div>
      </section>
      <SectionCarousel images={areasImages} />

      <section className="space-y-3">
        <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
          Newest listings
        </h2>
        {newestListings.length === 0 ? (
          <section className={`border-dashed p-8 text-center ${uiCardClass}`}>
            <p className="text-sm text-[color:var(--muted-foreground)]">
              No published listings in this sub-area yet.
            </p>
          </section>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {newestListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
