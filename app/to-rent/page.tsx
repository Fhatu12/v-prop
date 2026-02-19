import type { Metadata } from "next";
import { ListingCategory, SaleType } from "@prisma/client";
import { ListingResultsPage } from "@/components/listing-results-page";
import type { RouteSearchParams } from "@/lib/listings";
import { rentImages } from "@/lib/section-images";

export const metadata: Metadata = {
  title: "To Rent | v-property Vhembe",
  description: "Browse houses and apartments to rent in Vhembe district.",
};

type PageProps = {
  searchParams?: Promise<RouteSearchParams> | RouteSearchParams;
};

export default async function ToRentPage({ searchParams }: PageProps) {
  const resolvedSearchParams = (await searchParams) ?? {};

  return (
    <ListingResultsPage
      pathname="/to-rent"
      title="Property To Rent in Vhembe"
      subtitle="Explore rental homes and apartments across major Vhembe towns."
      queryOptions={{
        saleType: SaleType.TO_RENT,
        excludeCategories: [
          ListingCategory.COMMERCIAL,
          ListingCategory.DEVELOPMENT,
        ],
      }}
      searchParams={resolvedSearchParams}
      carouselImages={rentImages}
    />
  );
}
