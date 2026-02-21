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
import { buildAreaPath, resolveTownBySlug } from "@/lib/listings";
import { prisma } from "@/lib/prisma";
import { areasImages } from "@/lib/section-images";

type PageProps = {
  params: Promise<{ town: string }> | { town: string };
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { town } = await params;
  const townEntry = await resolveTownBySlug(town);

  if (!townEntry) {
    return {
      title: "Area | v-property",
      description: "Browse town-level property directories in Vhembe.",
    };
  }

  return {
    title: `${townEntry.town} Area Directory | v-property`,
    description: `Explore listing counts and new stock in ${townEntry.town}.`,
  };
}

export default async function TownAreaPage({ params }: PageProps) {
  const { town } = await params;
  const townEntry = await resolveTownBySlug(town);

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
        town: townEntry.town,
      },
    },
  } as const;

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
  const canonicalTownPath = townEntry.localMunicipalitySlug
    ? `/areas/limpopo/vhembe/${townEntry.localMunicipalitySlug}/${townEntry.townSlug}`
    : null;

  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
          Limpopo - Vhembe - {townEntry.town}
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
            href={buildAreaPath("/for-sale", townEntry)}
            className={uiButtonPrimaryClass}
          >
            Browse for sale
          </Link>
          <Link
            href={buildAreaPath("/to-rent", townEntry)}
            className={uiButtonSecondaryClass}
          >
            Browse to rent
          </Link>
        </div>
      </section>
      <section className={uiSectionCardClass}>
        <h2 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
          Recommended link
        </h2>
        {canonicalTownPath ? (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-[color:var(--muted-foreground)]">
              Browse this town using the municipality-aligned directory.
            </p>
            <Link href={canonicalTownPath} className={uiButtonSecondaryClass}>
              Open canonical page
            </Link>
          </div>
        ) : (
          <p className="mt-3 text-sm text-[color:var(--muted-foreground)]">
            This town is not yet mapped to a municipality.
          </p>
        )}
      </section>
      <SectionCarousel images={areasImages} />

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
