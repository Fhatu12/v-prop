import type { Metadata } from "next";
import { ListingCategory, SaleType } from "@prisma/client";
import { ListingResultsPage } from "@/components/listing-results-page";
import type { RouteSearchParams } from "@/lib/listings";
import { commercialImages } from "@/lib/section-images";

export const metadata: Metadata = {
  title: "Commercial For Sale | v-property",
  description:
    "Find retail, office, and mixed-use commercial property for sale in Vhembe.",
};

type PageProps = {
  searchParams?: Promise<RouteSearchParams> | RouteSearchParams;
};

export default async function CommercialForSalePage({
  searchParams,
}: PageProps) {
  const resolvedSearchParams = (await searchParams) ?? {};

  return (
    <ListingResultsPage
      pathname="/commercial/for-sale"
      title="Commercial Property For Sale"
      subtitle="Retail, mixed-use, and investment commercial opportunities."
      queryOptions={{
        saleType: SaleType.FOR_SALE,
        includeCategories: [ListingCategory.COMMERCIAL],
      }}
      searchParams={resolvedSearchParams}
      carouselImages={commercialImages}
    />
  );
}
