import type { Metadata } from "next";
import { ListingStatus, SaleType } from "@prisma/client";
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
  getVhembeSubAreaDirectoryByLocation,
  resolveVhembeTownByMunicipalitySlugs,
} from "@/lib/listings";
import { prisma } from "@/lib/prisma";
import { areasImages } from "@/lib/section-images";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

type PageProps = {
  params:
    | Promise<{ localMunicipality: string; town: string }>
    | { localMunicipality: string; town: string };
};

function formatLocalMunicipalityLabel(localMunicipality: string): string {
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
  const { localMunicipality, town } = await params;
  const townEntry = await resolveVhembeTownByMunicipalitySlugs(
    localMunicipality,
    town,
  );

  if (!townEntry) {
    return {
      title: "Area | v-property",
      description: "Browse town-level property directories in Vhembe.",
      alternates: {
        canonical: `${siteUrl}/areas/limpopo/vhembe/${localMunicipality}/${town}`,
      },
    };
  }

  return {
    title: `${townEntry.town} Area Directory | v-property`,
    description: `Explore listing counts and new stock in ${townEntry.town}.`,
    alternates: {
      canonical: `${siteUrl}/areas/limpopo/vhembe/${townEntry.localMunicipalitySlug}/${townEntry.townSlug}`,
    },
  };
}

export default async function MunicipalityTownAreaPage({ params }: PageProps) {
  const { localMunicipality, town } = await params;
  const townEntry = await resolveVhembeTownByMunicipalitySlugs(
    localMunicipality,
    town,
  );

  if (!townEntry) {
    notFound();
  }

  const whereBase = {
    status: ListingStatus.ACTIVE,
    publishedAt: {
      not: null,
    },
    location: {
      is: {
        province: "Limpopo",
        district: "Vhembe",
        localMunicipality: townEntry.localMunicipality,
        town: townEntry.town,
      },
    },
  } as const;

  const [forSaleCount, toRentCount, newestListings, subAreas] =
    await Promise.all([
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
      getVhembeSubAreaDirectoryByLocation(
        townEntry.localMunicipality,
        townEntry.town,
      ).catch(() => []),
    ]);

  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
          Limpopo - Vhembe -{" "}
          {formatLocalMunicipalityLabel(townEntry.localMunicipality)} -{" "}
          {townEntry.town}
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
            href={`/for-sale/limpopo/vhembe/${townEntry.localMunicipalitySlug}/${townEntry.townSlug}`}
            className={uiButtonPrimaryClass}
          >
            Browse for sale
          </Link>
          <Link
            href={`/to-rent/limpopo/vhembe/${townEntry.localMunicipalitySlug}/${townEntry.townSlug}`}
            className={uiButtonSecondaryClass}
          >
            Browse to rent
          </Link>
        </div>
        <div className="mt-3">
          <Link
            href={`/areas/${townEntry.townSlug}`}
            className={`${uiButtonSecondaryClass} min-h-0 px-3 py-1 text-xs`}
          >
            Legacy town page
          </Link>
        </div>
      </section>
      <SectionCarousel images={areasImages} />

      {subAreas.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
            Sub-areas
          </h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {subAreas.map((subAreaEntry) => (
              <article
                key={subAreaEntry.subAreaSlug}
                className={`space-y-3 p-4 ${uiCardClass}`}
              >
                <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
                  {subAreaEntry.subArea}
                </h3>
                <p className="text-sm text-[color:var(--muted-foreground)]">
                  {subAreaEntry.forSaleCount} for sale •{" "}
                  {subAreaEntry.toRentCount} to rent
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/areas/limpopo/vhembe/${subAreaEntry.localMunicipalitySlug}/${subAreaEntry.townSlug}/${subAreaEntry.subAreaSlug}`}
                    className={uiButtonSecondaryClass}
                  >
                    Browse sub-area
                  </Link>
                  <Link
                    href={`/for-sale/limpopo/vhembe/${subAreaEntry.localMunicipalitySlug}/${subAreaEntry.townSlug}/${subAreaEntry.subAreaSlug}`}
                    className={uiButtonPrimaryClass}
                  >
                    For sale
                  </Link>
                  <Link
                    href={`/to-rent/limpopo/vhembe/${subAreaEntry.localMunicipalitySlug}/${subAreaEntry.townSlug}/${subAreaEntry.subAreaSlug}`}
                    className={uiButtonSecondaryClass}
                  >
                    To rent
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
          Newest listings
        </h2>
        {newestListings.length === 0 ? (
          <section className={`border-dashed p-8 text-center ${uiCardClass}`}>
            <p className="text-sm text-[color:var(--muted-foreground)]">
              No published listings in this town yet.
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
