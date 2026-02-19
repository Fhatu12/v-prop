import type { Metadata } from "next";
import { ListingCategory, SaleType } from "@prisma/client";
import { ListingResultsPage } from "@/components/listing-results-page";
import type { RouteSearchParams } from "@/lib/listings";
import { buyImages } from "@/lib/section-images";

export const metadata: Metadata = {
  title: "For Sale | v-property Vhembe",
  description: "Browse homes, farms, and land for sale in Vhembe district.",
};

type PageProps = {
  searchParams?: Promise<RouteSearchParams> | RouteSearchParams;
};

export default async function ForSalePage({ searchParams }: PageProps) {
  const resolvedSearchParams = (await searchParams) ?? {};

  return (
    <ListingResultsPage
      pathname="/for-sale"
      title="Property For Sale in Vhembe"
      subtitle="Residential homes, farms, and land in Vhembe."
      queryOptions={{
        saleType: SaleType.FOR_SALE,
        excludeCategories: [
          ListingCategory.COMMERCIAL,
          ListingCategory.DEVELOPMENT,
        ],
      }}
      searchParams={resolvedSearchParams}
      carouselImages={buyImages}
    />
  );
}
