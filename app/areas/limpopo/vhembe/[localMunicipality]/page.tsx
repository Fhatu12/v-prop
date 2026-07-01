import type { Metadata } from "next";
import { SaleType } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  uiButtonPrimaryClass,
  uiButtonSecondaryClass,
  uiCardClass,
  uiSectionCardClass,
} from "@/components/ui";
import {
  buildPublicLiveListingWhere,
  getVhembeSubAreaDirectoryByLocation,
  getVhembeTownDirectoryByLocalMunicipality,
  resolveVhembeLocalMunicipalityBySlug,
} from "@/lib/listings";
import { prisma } from "@/lib/prisma";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

type PageProps = {
  params:
    | Promise<{ localMunicipality: string }>
    | { localMunicipality: string };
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
  const { localMunicipality } = await params;
  const municipality =
    await resolveVhembeLocalMunicipalityBySlug(localMunicipality);

  if (!municipality) {
    return {
      title: "Municipality Areas | v-property",
      description: "Browse town-level areas within Vhembe municipalities.",
      alternates: {
        canonical: `${siteUrl}/areas/limpopo/vhembe/${localMunicipality}`,
      },
    };
  }

  const label = formatLocalMunicipalityLabel(municipality.localMunicipality);
  return {
    title: `${label} Areas | v-property`,
    description: `Explore towns and listing counts in ${label}, Vhembe.`,
    alternates: {
      canonical: `${siteUrl}/areas/limpopo/vhembe/${municipality.localMunicipalitySlug}`,
    },
  };
}

export default async function LocalMunicipalityAreasPage({
  params,
}: PageProps) {
  const { localMunicipality } = await params;
  const [municipality, towns] = await Promise.all([
    resolveVhembeLocalMunicipalityBySlug(localMunicipality),
    getVhembeTownDirectoryByLocalMunicipality(localMunicipality),
  ]);

  if (!municipality) {
    notFound();
  }

  const [listingRows, topSubAreasByTownSlug] = await Promise.all([
    prisma.listing.findMany({
      where: buildPublicLiveListingWhere({
        location: {
          is: {
            province: "Limpopo",
            district: "Vhembe",
            localMunicipality: municipality.localMunicipality,
          },
        },
      }),
      select: {
        saleType: true,
        location: {
          select: {
            town: true,
          },
        },
      },
    }),
    Promise.all(
      towns.map(async (townEntry) => {
        const subAreas = await getVhembeSubAreaDirectoryByLocation(
          townEntry.localMunicipality,
          townEntry.town,
        );

        return [
          townEntry.townSlug,
          subAreas
            .slice()
            .sort(
              (left, right) =>
                right.totalCount - left.totalCount ||
                left.subArea.localeCompare(right.subArea),
            )
            .slice(0, 3),
        ] as const;
      }),
    ),
  ]);

  const listingCountsByTown = listingRows.reduce<
    Record<string, { forSaleCount: number; toRentCount: number }>
  >((accumulator, listing) => {
    const townName = listing.location.town;
    const currentCounts = accumulator[townName] ?? {
      forSaleCount: 0,
      toRentCount: 0,
    };

    if (listing.saleType === SaleType.FOR_SALE) {
      currentCounts.forSaleCount += 1;
    } else {
      currentCounts.toRentCount += 1;
    }

    accumulator[townName] = currentCounts;
    return accumulator;
  }, {});
  const topSubAreasByTownSlugMap = Object.fromEntries(topSubAreasByTownSlug);

  const municipalityLabel = formatLocalMunicipalityLabel(
    municipality.localMunicipality,
  );

  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
          Limpopo - Vhembe - {municipalityLabel}
        </h1>
        <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
          Browse towns in this local municipality.
        </p>
      </section>

      {towns.length === 0 ? (
        <section className={`border-dashed p-8 text-center ${uiCardClass}`}>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            No towns available yet.
          </p>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {towns.map((town) => {
            const listingCounts = listingCountsByTown[town.town] ?? {
              forSaleCount: 0,
              toRentCount: 0,
            };
            const townTotalCount =
              listingCounts.forSaleCount + listingCounts.toRentCount;
            const topSubAreas = topSubAreasByTownSlugMap[town.townSlug] ?? [];

            return (
              <article
                key={town.townSlug}
                className={`space-y-3 ${uiSectionCardClass}`}
              >
                <h2 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
                  {town.town}
                </h2>
                <p className="text-sm text-[color:var(--muted-foreground)]">
                  {(townTotalCount || town.listingCount).toLocaleString()}{" "}
                  listing
                  {(townTotalCount || town.listingCount) === 1 ? "" : "s"}
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-2.5 py-1 font-medium text-[color:var(--muted-foreground)]">
                    {listingCounts.forSaleCount} for sale
                  </span>
                  <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-2.5 py-1 font-medium text-[color:var(--muted-foreground)]">
                    {listingCounts.toRentCount} to rent
                  </span>
                </div>
                {topSubAreas.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium uppercase tracking-wide text-[color:var(--muted-foreground)]">
                      Top sub-areas
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {topSubAreas.map((subAreaEntry) => (
                        <Link
                          key={subAreaEntry.subAreaSlug}
                          href={`/areas/limpopo/vhembe/${town.localMunicipalitySlug}/${town.townSlug}/${subAreaEntry.subAreaSlug}`}
                          className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-2.5 py-1 text-xs text-[color:var(--foreground)] transition hover:border-[color:var(--accent)]"
                        >
                          {subAreaEntry.subArea} ({subAreaEntry.totalCount})
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/areas/limpopo/vhembe/${town.localMunicipalitySlug}/${town.townSlug}`}
                    className={uiButtonSecondaryClass}
                  >
                    Town directory
                  </Link>
                  <Link
                    href={`/for-sale/limpopo/vhembe/${town.localMunicipalitySlug}/${town.townSlug}`}
                    className={uiButtonPrimaryClass}
                  >
                    For sale
                  </Link>
                  <Link
                    href={`/to-rent/limpopo/vhembe/${town.localMunicipalitySlug}/${town.townSlug}`}
                    className={uiButtonSecondaryClass}
                  >
                    To rent
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
