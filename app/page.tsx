import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import heroRuralSettlementImage from "@/public/images/hero/hero-rural-settlement.jpg";
import { ListingCard } from "@/components/listing-card";
import { SearchForm } from "@/components/search-form";
import {
  uiButtonPrimaryClass,
  uiButtonSecondaryClass,
  uiCardClass,
  uiSectionCardClass,
} from "@/components/ui";
import {
  buildAreaPath,
  buildPublicLiveListingWhere,
  getTownOptions,
  getTownRouteMap,
  getVhembeLocalMunicipalityDirectory,
  type ListingWithRelations,
  type TownRouteMapEntry,
  toSlug,
} from "@/lib/listings";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "v-property | Home",
  description:
    "Browse local property listings in Limpopo/Vhembe on v-property.",
};

const fallbackDrilldown: Record<string, string[]> = {
  Thohoyandou: [],
  "Louis Trichardt (Makhado)": [],
  Musina: [],
  Malamulele: [],
};

type MunicipalityDirectoryItem = {
  localMunicipality: string;
  localMunicipalitySlug: string;
  listingCount: number;
  townCount: number;
};

const fallbackMunicipalities: MunicipalityDirectoryItem[] = [
  {
    localMunicipality: "Makhado",
    localMunicipalitySlug: toSlug("Makhado"),
    listingCount: 0,
    townCount: 0,
  },
  {
    localMunicipality: "Thulamela",
    localMunicipalitySlug: toSlug("Thulamela"),
    listingCount: 0,
    townCount: 0,
  },
  {
    localMunicipality: "Collins Chabane",
    localMunicipalitySlug: toSlug("Collins Chabane"),
    listingCount: 0,
    townCount: 0,
  },
];

export default async function HomePage() {
  let towns = Object.keys(fallbackDrilldown);
  let featuredListings: ListingWithRelations[] = [];
  let municipalities = fallbackMunicipalities;
  let townRouteMap: Record<string, TownRouteMapEntry> = Object.fromEntries(
    towns.map((town) => [
      town,
      {
        province: "Limpopo",
        district: "Vhembe",
        town,
        provinceSlug: toSlug("Limpopo"),
        districtSlug: toSlug("Vhembe"),
        townSlug: toSlug(town),
      },
    ]),
  );

  try {
    const [townOptions, townRoutes, municipalityDirectory, featured] =
      await Promise.all([
      getTownOptions(),
      getTownRouteMap(),
      getVhembeLocalMunicipalityDirectory(),
      prisma.listing.findMany({
        where: buildPublicLiveListingWhere({
          featured: true,
        }),
        include: {
          location: true,
          agent: true,
        },
        orderBy: {
          publishedAt: "desc",
        },
        take: 6,
      }),
    ]);

    if (townOptions.length > 0) {
      towns = townOptions;
    }

    if (Object.keys(townRoutes).length > 0) {
      townRouteMap = townRoutes;
    }

    if (municipalityDirectory.length > 0) {
      municipalities = municipalityDirectory;
    }

    featuredListings = featured;
  } catch {
    // If the database is not ready yet, keep rendering with fallback content.
  }

  const curatedMunicipalities = municipalities.slice(0, 3);
  const curatedTowns = towns.slice(0, 6);

  return (
    <main className="space-y-8">
      <section
        className={`relative min-h-[280px] overflow-hidden sm:min-h-[320px] ${uiSectionCardClass}`}
      >
        <Image
          src={heroRuralSettlementImage}
          alt="Rural settlement and landscape in Vhembe"
          fill
          priority
          sizes="(max-width: 768px) 100vw, 1152px"
          className="object-cover"
        />
        <div
          className="absolute inset-0 bg-[color:var(--foreground)]/50"
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-3xl py-6 sm:py-10">
          <p className="text-sm font-semibold uppercase tracking-wide text-[color:var(--primary-foreground)]">
            Property portal for Limpopo / Vhembe
          </p>
          <h1 className="font-serif mt-2 text-4xl font-semibold tracking-tight text-[color:var(--primary-foreground)] sm:text-5xl">
            Browse local property listings in Limpopo/Vhembe
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[color:var(--primary-foreground)]">
            v-property helps users discover listings and forward enquiries to
            the relevant listing practitioner or responsible contact.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/for-sale" className={uiButtonPrimaryClass}>
              Browse listings
            </Link>
            <Link href="/how-it-works" className={uiButtonSecondaryClass}>
              How it works
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-[color:var(--primary-foreground)]/90">
            <span className="rounded-full border border-white/40 bg-white/10 px-3 py-1">
              Limpopo
            </span>
            <span className="rounded-full border border-white/40 bg-white/10 px-3 py-1">
              Vhembe
            </span>
            <span className="rounded-full border border-white/40 bg-white/10 px-3 py-1">
              Local Municipality
            </span>
            <span className="rounded-full border border-white/40 bg-white/10 px-3 py-1">
              Town
            </span>
            <span className="rounded-full border border-white/40 bg-white/10 px-3 py-1">
              Sub-area
            </span>
          </div>
        </div>
      </section>

      <SearchForm towns={towns} townRouteMap={townRouteMap} />

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
            Explore Vhembe quickly
          </h2>
          <Link
            href="/areas/limpopo/vhembe"
            className="text-sm font-medium text-[var(--brand)]"
          >
            Full area directory
          </Link>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <article className={`space-y-3 ${uiSectionCardClass}`}>
            <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
              Browse by goal
            </h3>
            <p className="text-sm text-[color:var(--muted-foreground)]">
              Jump straight to the route that matches your intent.
            </p>
            <div className="flex flex-col gap-2 text-sm">
              <Link href="/for-sale" className="font-medium text-[var(--brand)]">
                Buy homes and land
              </Link>
              <Link href="/to-rent" className="font-medium text-[var(--brand)]">
                Rent homes and apartments
              </Link>
              <Link
                href="/commercial/for-sale"
                className="font-medium text-[var(--brand)]"
              >
                Commercial property
              </Link>
              <Link
                href="/estate-agents"
                className="font-medium text-[var(--brand)]"
              >
                Verified practitioners
              </Link>
            </div>
          </article>

          <article className={`space-y-3 ${uiSectionCardClass}`}>
            <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
              Municipality overview
            </h3>
            <p className="text-sm text-[color:var(--muted-foreground)]">
              Start at municipality level, then drill down into towns.
            </p>
            <div className="space-y-2">
              {curatedMunicipalities.map((entry) => (
                <Link
                  key={entry.localMunicipalitySlug}
                  href={`/areas/limpopo/vhembe/${entry.localMunicipalitySlug}`}
                  className="flex items-center justify-between rounded-xl border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-2 text-sm transition hover:border-[color:var(--accent)]"
                >
                  <span className="font-medium text-[color:var(--foreground)]">
                    {entry.localMunicipality}
                  </span>
                  <span className="text-xs text-[color:var(--muted-foreground)]">
                    {entry.townCount} towns
                  </span>
                </Link>
              ))}
            </div>
          </article>

          <article className={`space-y-3 ${uiSectionCardClass}`}>
            <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
              Town shortcuts
            </h3>
            <p className="text-sm text-[color:var(--muted-foreground)]">
              Use quick links for common buy/rent searches by town.
            </p>
            <div className="space-y-2">
              {curatedTowns.map((town) => {
                const routeEntry = townRouteMap[town];
                const areaHref = routeEntry?.localMunicipalitySlug
                  ? `/areas/limpopo/vhembe/${routeEntry.localMunicipalitySlug}/${routeEntry.townSlug}`
                  : `/areas/${routeEntry ? routeEntry.townSlug : toSlug(town)}`;
                const buyHref = routeEntry
                  ? buildAreaPath("/for-sale", routeEntry)
                  : `/for-sale?town=${encodeURIComponent(town)}`;
                const rentHref = routeEntry
                  ? buildAreaPath("/to-rent", routeEntry)
                  : `/to-rent?town=${encodeURIComponent(town)}`;

                return (
                  <div
                    key={town}
                    className="rounded-xl border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-2"
                  >
                    <p className="text-sm font-medium text-[color:var(--foreground)]">
                      {town}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-2 text-xs">
                      <Link href={buyHref} className="font-medium text-[var(--brand)]">
                        Buy
                      </Link>
                      <Link
                        href={rentHref}
                        className="font-medium text-[var(--brand)]"
                      >
                        Rent
                      </Link>
                      <Link
                        href={areaHref}
                        className="font-medium text-[var(--brand)]"
                      >
                        Area
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
            Featured in Vhembe
          </h2>
          <Link
            href="/for-sale"
            className="text-sm font-medium text-[var(--brand)]"
          >
            View all
          </Link>
        </div>
        {featuredListings.length === 0 ? (
          <section className={`border-dashed p-8 text-center ${uiCardClass}`}>
            <p className="text-sm text-[color:var(--muted-foreground)]">
              Featured listings will appear here once published.
            </p>
          </section>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featuredListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
