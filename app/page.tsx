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
  {
    localMunicipality: "Musina",
    localMunicipalitySlug: toSlug("Musina"),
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

  const curatedMunicipalities = municipalities.slice(0, 4);
  const curatedTowns = towns.slice(0, 6);

  return (
    <main className="space-y-8">
      <section className={`relative overflow-hidden p-0 ${uiCardClass}`}>
        <Image
          src={heroRuralSettlementImage}
          alt="Rural settlement and landscape in Vhembe"
          fill
          priority
          sizes="(max-width: 768px) 100vw, 1152px"
          className="object-cover"
        />
        <div
          className="absolute inset-0 bg-[color:var(--foreground)]/45"
          aria-hidden="true"
        />
        <div className="relative z-10 grid gap-4 p-4 sm:gap-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-end lg:p-10">
          <div className="max-w-3xl sm:py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--primary-foreground)]/90 sm:text-sm">
              Property portal for Limpopo / Vhembe
            </p>
            <h1 className="font-serif mt-2 max-w-2xl text-2xl font-semibold tracking-tight text-[color:var(--primary-foreground)] sm:mt-3 sm:text-5xl">
              Find property across Vhembe, without the national portal noise.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[color:var(--primary-foreground)]/92 sm:mt-4 sm:text-base">
              Search local property listings, explore familiar towns, and send
              enquiries through a calmer Limpopo-first marketplace.
            </p>
            <div className="mt-3 hidden flex-wrap gap-2 text-xs font-medium text-[color:var(--primary-foreground)] sm:mt-5 sm:flex">
              <span className="rounded-full border border-white/35 bg-white/10 px-3 py-1.5">
                Limpopo / Vhembe only
              </span>
              <span className="rounded-full border border-white/35 bg-white/10 px-3 py-1.5">
                Freshness checked
              </span>
              <span className="hidden rounded-full border border-white/35 bg-white/10 px-3 py-1.5 sm:inline-flex">
                Enquiries forwarded to the relevant practitioner
              </span>
            </div>
          </div>
          <div className="lg:justify-self-end lg:self-center lg:w-full">
            <SearchForm
              towns={towns}
              townRouteMap={townRouteMap}
              variant="hero"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted-foreground)]">
            Start with intent
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
            Choose a clear route into the marketplace
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <article className={`space-y-4 ${uiSectionCardClass}`}>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
                Buy
              </p>
              <h3 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
                Homes, land, and local opportunity
              </h3>
              <p className="text-sm leading-relaxed text-[color:var(--muted-foreground)]">
                Search property for sale across Vhembe with familiar place-led
                browsing and direct listing detail access.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/for-sale" className={uiButtonPrimaryClass}>
                Browse homes for sale
              </Link>
              <Link
                href="/areas/limpopo/vhembe"
                className={uiButtonSecondaryClass}
              >
                Explore local areas
              </Link>
            </div>
          </article>

          <article className={`space-y-4 ${uiSectionCardClass}`}>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
                Rent
              </p>
              <h3 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
                Practical rental search with direct enquiry paths
              </h3>
              <p className="text-sm leading-relaxed text-[color:var(--muted-foreground)]">
                Move quickly from town search to listing comparison, then send
                an enquiry to the relevant listing practitioner.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/to-rent" className={uiButtonPrimaryClass}>
                Browse rentals
              </Link>
              <Link href="/estate-agents" className={uiButtonSecondaryClass}>
                View verified practitioners
              </Link>
            </div>
          </article>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted-foreground)]">
              Area discovery
            </p>
            <h2 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
              Explore Vhembe through local places
            </h2>
          </div>
          <Link
            href="/areas/limpopo/vhembe"
            className="text-sm font-medium text-[var(--brand)]"
          >
            Full area directory
          </Link>
        </div>
        <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
          <article className={`space-y-4 ${uiSectionCardClass}`}>
            <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
              Municipality overview
            </h3>
            <p className="text-sm text-[color:var(--muted-foreground)]">
              Start wide, then drill down into towns and sub-areas with a clean
              local browse path.
            </p>
            <div className="space-y-2">
              {curatedMunicipalities.map((entry) => (
                <Link
                  key={entry.localMunicipalitySlug}
                  href={`/areas/limpopo/vhembe/${entry.localMunicipalitySlug}`}
                  className="flex items-center justify-between rounded-2xl border border-[color:var(--border)] bg-[color:var(--muted)] px-4 py-3 text-sm transition hover:border-[color:var(--accent)]"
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

          <article className={`space-y-4 ${uiSectionCardClass}`}>
            <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
              Town drilldown
            </h3>
            <p className="text-sm text-[color:var(--muted-foreground)]">
              Browse a short, curated set of familiar towns instead of a portal
              directory wall.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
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
                    className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--muted)] px-4 py-3"
                  >
                    <p className="text-base font-medium text-[color:var(--foreground)]">
                      {town}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <Link
                        href={buyHref}
                        className="font-medium text-[var(--brand)]"
                      >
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
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted-foreground)]">
              Featured
            </p>
            <h2 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
              Featured in Vhembe
            </h2>
          </div>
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
              <ListingCard
                key={listing.id}
                listing={listing}
                variant="featured"
              />
            ))}
          </div>
        )}
      </section>

      <section
        className={`grid gap-3 px-5 py-4 text-sm sm:grid-cols-3 ${uiCardClass}`}
      >
        <div>
          <p className="font-semibold text-[color:var(--foreground)]">
            Limpopo / Vhembe only
          </p>
          <p className="text-[color:var(--muted-foreground)]">
            A tighter local scope keeps browsing calmer and more relevant.
          </p>
        </div>
        <div>
          <p className="font-semibold text-[color:var(--foreground)]">
            Freshness checked
          </p>
          <p className="text-[color:var(--muted-foreground)]">
            Live listings surface existing freshness cues before users enquire.
          </p>
        </div>
        <div>
          <p className="font-semibold text-[color:var(--foreground)]">
            Portal-only enquiry flow
          </p>
          <p className="text-[color:var(--muted-foreground)]">
            v-property forwards enquiries and does not negotiate transactions.
          </p>
        </div>
      </section>
    </main>
  );
}
