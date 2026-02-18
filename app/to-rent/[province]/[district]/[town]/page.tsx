import type { Metadata } from "next";
import { ListingCategory, SaleType } from "@prisma/client";
import { notFound } from "next/navigation";
import { ListingResultsPage } from "@/components/listing-results-page";
import {
  resolveLocationFromSlugs,
  type RouteSearchParams,
} from "@/lib/listings";

type PageProps = {
  params:
    | Promise<{ province: string; district: string; town: string }>
    | { province: string; district: string; town: string };
  searchParams?: Promise<RouteSearchParams> | RouteSearchParams;
};

function isTownClearRequested(searchParams: RouteSearchParams): boolean {
  const clearTownValue = searchParams.clearTown;
  return Array.isArray(clearTownValue)
    ? clearTownValue[0] === "1"
    : clearTownValue === "1";
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { province, district, town } = await params;
  const location = await resolveLocationFromSlugs(province, district, town);

  if (!location) {
    return {
      title: "To Rent Area | v-property",
      description: "Browse rental properties by area in Vhembe.",
    };
  }

  return {
    title: `${location.town} Property To Rent | v-property`,
    description: `Explore rental properties in ${location.town}, ${location.district}, ${location.province}.`,
  };
}

export default async function ToRentAreaPage({
  params,
  searchParams,
}: PageProps) {
  const { province, district, town } = await params;
  const location = await resolveLocationFromSlugs(province, district, town);

  if (!location) {
    notFound();
  }

  const resolvedSearchParams = (await searchParams) ?? {};
  const clearTown = isTownClearRequested(resolvedSearchParams);
  const nextSearchParams = clearTown
    ? resolvedSearchParams
    : { ...resolvedSearchParams, town: location.town };
  const pathname = `/to-rent/${province}/${district}/${town}`;

  return (
    <ListingResultsPage
      pathname={pathname}
      title={`Property To Rent in ${location.town}`}
      subtitle={`${location.district}, ${location.province}`}
      queryOptions={{
        saleType: SaleType.TO_RENT,
        excludeCategories: [
          ListingCategory.COMMERCIAL,
          ListingCategory.DEVELOPMENT,
        ],
        locationContext: clearTown
          ? {
              province: location.province,
              district: location.district,
            }
          : {
              province: location.province,
              district: location.district,
              town: location.town,
            },
      }}
      searchParams={nextSearchParams}
      lockedTown={clearTown ? undefined : location.town}
    />
  );
}
