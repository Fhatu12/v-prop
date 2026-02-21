import type { Metadata } from "next";
import { ListingCategory, SaleType } from "@prisma/client";
import { notFound } from "next/navigation";
import { ListingResultsPage } from "@/components/listing-results-page";
import {
  resolveVhembeTownByMunicipalitySlugs,
  type RouteSearchParams,
} from "@/lib/listings";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

type PageProps = {
  params:
    | Promise<{ localMunicipality: string; town: string }>
    | { localMunicipality: string; town: string };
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
  const { localMunicipality, town } = await params;
  const location = await resolveVhembeTownByMunicipalitySlugs(
    localMunicipality,
    town,
  );

  if (!location) {
    return {
      title: "To Rent Area | v-property",
      description: "Browse rental properties by area in Vhembe.",
      alternates: {
        canonical: `${siteUrl}/to-rent/limpopo/vhembe/${localMunicipality}/${town}`,
      },
    };
  }

  return {
    title: `${location.town} Property To Rent | v-property`,
    description: `Explore rental properties in ${location.town}, Vhembe, Limpopo.`,
    alternates: {
      canonical: `${siteUrl}/to-rent/limpopo/vhembe/${location.localMunicipalitySlug}/${location.townSlug}`,
    },
  };
}

export default async function ToRentMunicipalityTownPage({
  params,
  searchParams,
}: PageProps) {
  const { localMunicipality, town } = await params;
  const location = await resolveVhembeTownByMunicipalitySlugs(
    localMunicipality,
    town,
  );

  if (!location) {
    notFound();
  }

  const resolvedSearchParams = (await searchParams) ?? {};
  const clearTown = isTownClearRequested(resolvedSearchParams);
  const nextSearchParams = clearTown
    ? resolvedSearchParams
    : { ...resolvedSearchParams, town: location.town };
  const pathname = `/to-rent/limpopo/vhembe/${localMunicipality}/${town}`;

  return (
    <ListingResultsPage
      pathname={pathname}
      title={`Property To Rent in ${location.town}`}
      subtitle="Vhembe, Limpopo"
      queryOptions={{
        saleType: SaleType.TO_RENT,
        excludeCategories: [
          ListingCategory.COMMERCIAL,
          ListingCategory.DEVELOPMENT,
        ],
        locationContext: clearTown
          ? {
              province: "Limpopo",
              district: "Vhembe",
              localMunicipality: location.localMunicipality,
            }
          : {
              province: "Limpopo",
              district: "Vhembe",
              localMunicipality: location.localMunicipality,
              town: location.town,
            },
      }}
      searchParams={nextSearchParams}
      lockedTown={clearTown ? undefined : location.town}
    />
  );
}
