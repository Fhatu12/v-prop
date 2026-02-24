import type { Metadata } from "next";
import { ListingStatus } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";
import { ListingCard } from "@/components/listing-card";
import { SearchForm } from "@/components/search-form";
import { uiCardClass, uiSectionCardClass } from "@/components/ui";
import {
  buildAreaPath,
  getAreaDrilldown,
  getTownOptions,
  getTownRouteMap,
  type ListingWithRelations,
  toSlug,
} from "@/lib/listings";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "v-property | Home",
  description:
    "v-property is a Vhembe property search portal for rural to semi-rural listings.",
};

const fallbackDrilldown: Record<string, string[]> = {
  Thohoyandou: ["Sibasa", "Maniini"],
  "Louis Trichardt (Makhado)": ["Newtown", "Songozwi"],
  Musina: ["Nancefield"],
  Malamulele: ["Section E"],
};

export default async function HomePage() {
  let towns = Object.keys(fallbackDrilldown);
  let areaDrilldown = fallbackDrilldown;
  let featuredListings: ListingWithRelations[] = [];
  let townRouteMap = Object.fromEntries(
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
    const [townOptions, areaOptions, townRoutes, featured] = await Promise.all([
      getTownOptions(),
      getAreaDrilldown(),
      getTownRouteMap(),
      prisma.listing.findMany({
        where: {
          featured: true,
          status: ListingStatus.ACTIVE,
          publishedAt: {
            not: null,
          },
        },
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

    if (Object.keys(areaOptions).length > 0) {
      areaDrilldown = areaOptions;
    }

    if (Object.keys(townRoutes).length > 0) {
      townRouteMap = townRoutes;
    }

    featuredListings = featured;
  } catch {
    // If the database is not ready yet, keep rendering with fallback content.
  }

  return (
    <main className="space-y-8">
      <section
        className={`relative min-h-[280px] overflow-hidden sm:min-h-[320px] ${uiSectionCardClass}`}
      >
        <Image
          src="/images/hero/hero-rural-settlement.jpg"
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
            Vhembe, Limpopo
          </p>
          <h1 className="font-serif mt-2 text-4xl font-semibold tracking-tight text-[color:var(--primary-foreground)] sm:text-5xl">
            v-property for Vhembe homes, rentals, farms, and land
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[color:var(--primary-foreground)]">
            Browse local listings with practical filters and area drilldown
            navigation built for rural to semi-rural communities.
          </p>
        </div>
      </section>

      <SearchForm towns={towns} townRouteMap={townRouteMap} />

      <section className={uiSectionCardClass}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
            Browse by area
          </h2>
          <Link
            href="/areas/limpopo/vhembe"
            className="text-sm font-medium text-[var(--brand)]"
          >
            Browse areas
          </Link>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted-foreground)]">
          Quick links by town to jump straight into listing results.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {Object.entries(areaDrilldown).map(([town, areas]) => (
            <article
              key={town}
              className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--card)] p-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
                  {town}
                </h3>
                <Link
                  href={
                    townRouteMap[town]
                      ? buildAreaPath("/for-sale", townRouteMap[town])
                      : `/for-sale?town=${encodeURIComponent(town)}`
                  }
                  className="text-sm font-medium text-[var(--brand)]"
                >
                  View listings
                </Link>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {areas.map((area) => (
                  <span
                    key={`${town}-${area}`}
                    className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs text-[color:var(--muted-foreground)]"
                  >
                    {area}
                  </span>
                ))}
              </div>
            </article>
          ))}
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
