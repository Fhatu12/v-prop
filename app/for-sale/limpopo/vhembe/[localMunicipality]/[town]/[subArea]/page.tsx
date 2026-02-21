import type { Metadata } from "next";
import { ListingCategory, SaleType } from "@prisma/client";
import { notFound } from "next/navigation";
import { ListingResultsPage } from "@/components/listing-results-page";
import {
  resolveVhembeSubAreaBySlugs,
  type RouteSearchParams,
} from "@/lib/listings";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

type PageProps = {
  params:
    | Promise<{ localMunicipality: string; town: string; subArea: string }>
    | { localMunicipality: string; town: string; subArea: string };
  searchParams?: Promise<RouteSearchParams> | RouteSearchParams;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { localMunicipality, town, subArea } = await params;
  const location = await resolveVhembeSubAreaBySlugs(
    localMunicipality,
    town,
    subArea,
  );

  if (!location) {
    return {
      title: "For Sale Sub-area | v-property",
      description: "Browse properties for sale by sub-area in Vhembe.",
      alternates: {
        canonical: `${siteUrl}/for-sale/limpopo/vhembe/${localMunicipality}/${town}/${subArea}`,
      },
    };
  }

  return {
    title: `${location.subArea} Property For Sale | v-property`,
    description: `Explore properties for sale in ${location.subArea}, ${location.town}, Vhembe, Limpopo.`,
    alternates: {
      canonical: `${siteUrl}/for-sale/limpopo/vhembe/${location.localMunicipalitySlug}/${location.townSlug}/${location.subAreaSlug}`,
    },
  };
}

export default async function ForSaleMunicipalityTownSubAreaPage({
  params,
  searchParams,
}: PageProps) {
  const { localMunicipality, town, subArea } = await params;
  const location = await resolveVhembeSubAreaBySlugs(
    localMunicipality,
    town,
    subArea,
  );

  if (!location) {
    notFound();
  }

  const resolvedSearchParams = (await searchParams) ?? {};
  const nextSearchParams = {
    ...resolvedSearchParams,
    town: location.town,
    subArea: location.subArea,
  };
  const pathname = `/for-sale/limpopo/vhembe/${localMunicipality}/${town}/${subArea}`;

  return (
    <ListingResultsPage
      pathname={pathname}
      title={`Property For Sale in ${location.subArea}`}
      subtitle={`${location.town}, Vhembe, Limpopo`}
      queryOptions={{
        saleType: SaleType.FOR_SALE,
        excludeCategories: [
          ListingCategory.COMMERCIAL,
          ListingCategory.DEVELOPMENT,
        ],
        locationContext: {
          province: "Limpopo",
          district: "Vhembe",
          localMunicipality: location.localMunicipality,
          town: location.town,
          subArea: location.subArea,
        },
      }}
      searchParams={nextSearchParams}
      lockedTown={location.town}
    />
  );
}
