import type { Metadata } from "next";
import { ListingStatus, SaleType } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingCard } from "@/components/listing-card";
import { buildAreaPath, resolveTownBySlug } from "@/lib/listings";
import { prisma } from "@/lib/prisma";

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

  return (
    <main className="space-y-6">
      <section className="rounded-xl border border-[var(--border)] bg-white p-6">
        <h1 className="text-2xl font-semibold text-slate-900">
          {townEntry.town}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Listing directory overview for {townEntry.district},{" "}
          {townEntry.province}.
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <span className="rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-700">
            {forSaleCount} for sale
          </span>
          <span className="rounded-full bg-sky-50 px-3 py-1 font-medium text-sky-700">
            {toRentCount} to rent
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={buildAreaPath("/for-sale", townEntry)}
            className="rounded-md bg-[var(--brand)] px-3 py-2 text-xs font-semibold text-white"
          >
            Browse for sale
          </Link>
          <Link
            href={buildAreaPath("/to-rent", townEntry)}
            className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            Browse to rent
          </Link>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Newest listings
        </h2>
        {newestListings.length === 0 ? (
          <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm text-slate-600">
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
