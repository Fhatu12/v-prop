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
      title: "To Rent Sub-area | v-property",
      description: "Browse rental properties by sub-area in Vhembe.",
      alternates: {
        canonical: `${siteUrl}/to-rent/limpopo/vhembe/${localMunicipality}/${town}/${subArea}`,
      },
    };
  }

  return {
    title: `${location.subArea} Property To Rent | v-property`,
    description: `Explore rental properties in ${location.subArea}, ${location.town}, Vhembe, Limpopo.`,
    alternates: {
      canonical: `${siteUrl}/to-rent/limpopo/vhembe/${location.localMunicipalitySlug}/${location.townSlug}/${location.subAreaSlug}`,
    },
  };
}

export default async function ToRentMunicipalityTownSubAreaPage({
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
  const pathname = `/to-rent/limpopo/vhembe/${localMunicipality}/${town}/${subArea}`;

  return (
    <ListingResultsPage
      pathname={pathname}
      title={`Property To Rent in ${location.subArea}`}
      subtitle={`${location.town}, Vhembe, Limpopo`}
      queryOptions={{
        saleType: SaleType.TO_RENT,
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
