import type { Metadata } from "next";
import { ListingStatus } from "@prisma/client";
import Link from "next/link";
import { ListingCard } from "@/components/listing-card";
import { SearchForm } from "@/components/search-form";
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
      <section className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
          Vhembe, Limpopo
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          v-property for Vhembe homes, rentals, farms, and land
        </h1>
        <p className="mt-2 max-w-3xl text-slate-600">
          Browse local listings with practical filters and area drilldown
          navigation built for rural to semi-rural communities.
        </p>
      </section>

      <SearchForm towns={towns} townRouteMap={townRouteMap} />

      <section className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">Browse by area</h2>
        <p className="mt-2 text-sm text-slate-600">
          Quick links by town to jump straight into listing results.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {Object.entries(areaDrilldown).map(([town, areas]) => (
            <article
              key={town}
              className="rounded-xl border border-slate-200 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900">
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
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700"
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
          <h2 className="text-xl font-semibold text-slate-900">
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
          <section className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <p className="text-sm text-slate-600">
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
