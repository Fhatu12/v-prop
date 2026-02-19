import type { Metadata } from "next";
import { ListingCategory, SaleType } from "@prisma/client";
import { ListingResultsPage } from "@/components/listing-results-page";
import type { RouteSearchParams } from "@/lib/listings";
import { commercialImages } from "@/lib/section-images";

export const metadata: Metadata = {
  title: "Commercial To Rent | v-property",
  description:
    "Find commercial spaces to rent in Vhembe, including office, retail, and warehouse stock.",
};

type PageProps = {
  searchParams?: Promise<RouteSearchParams> | RouteSearchParams;
};

export default async function CommercialToRentPage({
  searchParams,
}: PageProps) {
  const resolvedSearchParams = (await searchParams) ?? {};

  return (
    <ListingResultsPage
      pathname="/commercial/to-rent"
      title="Commercial Property To Rent"
      subtitle="Find office, warehouse, and retail spaces available now."
      queryOptions={{
        saleType: SaleType.TO_RENT,
        includeCategories: [ListingCategory.COMMERCIAL],
      }}
      searchParams={resolvedSearchParams}
      carouselImages={commercialImages}
    />
  );
}
