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
      title: "For Sale Area | v-property",
      description: "Browse properties for sale by area in Vhembe.",
      alternates: {
        canonical: `${siteUrl}/for-sale/limpopo/vhembe/${localMunicipality}/${town}`,
      },
    };
  }

  return {
    title: `${location.town} Property For Sale | v-property`,
    description: `Explore properties for sale in ${location.town}, Vhembe, Limpopo.`,
    alternates: {
      canonical: `${siteUrl}/for-sale/limpopo/vhembe/${location.localMunicipalitySlug}/${location.townSlug}`,
    },
  };
}

export default async function ForSaleMunicipalityTownPage({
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
  const pathname = `/for-sale/limpopo/vhembe/${localMunicipality}/${town}`;

  return (
    <ListingResultsPage
      pathname={pathname}
      title={`Property For Sale in ${location.town}`}
      subtitle="Vhembe, Limpopo"
      queryOptions={{
        saleType: SaleType.FOR_SALE,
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
