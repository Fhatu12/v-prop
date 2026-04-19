import type { MetadataRoute } from "next";
import { buildPublicLiveListingWhere } from "@/lib/listings";
import { prisma } from "@/lib/prisma";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const maxCanonicalTownEntries = 1000;
const maxCanonicalSubAreaEntries = 2000;

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/for-sale`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/to-rent`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/areas`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/areas/limpopo/vhembe`,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/commercial/for-sale`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/commercial/to-rent`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/how-it-works`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/privacy`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/legal`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const listingEntries = await prisma.listing
    .findMany({
      where: buildPublicLiveListingWhere(),
      select: {
        id: true,
        updatedAt: true,
      },
      orderBy: {
        updatedAt: "desc",
      },
    })
    .catch(() => []);

  const canonicalTownEntries = await prisma.location
    .findMany({
      where: {
        province: "Limpopo",
        district: "Vhembe",
        localMunicipality: {
          not: null,
        },
        listings: {
          some: buildPublicLiveListingWhere(),
        },
      },
      select: {
        localMunicipality: true,
        town: true,
      },
      distinct: ["localMunicipality", "town"],
      orderBy: [{ localMunicipality: "asc" }, { town: "asc" }],
      take: maxCanonicalTownEntries,
    })
    .catch(() => []);

  const canonicalSubAreaEntries = await prisma.location
    .findMany({
      where: {
        province: "Limpopo",
        district: "Vhembe",
        localMunicipality: {
          not: null,
        },
        subArea: {
          not: null,
        },
        listings: {
          some: buildPublicLiveListingWhere(),
        },
      },
      select: {
        localMunicipality: true,
        town: true,
        subArea: true,
      },
      distinct: ["localMunicipality", "town", "subArea"],
      orderBy: [
        { localMunicipality: "asc" },
        { town: "asc" },
        { subArea: "asc" },
      ],
      take: maxCanonicalSubAreaEntries,
    })
    .catch(() => []);

  const canonicalLocations = canonicalTownEntries.reduce<
    Array<{ localMunicipalitySlug: string; townSlug: string }>
  >((accumulator, entry) => {
    if (!entry.localMunicipality) {
      return accumulator;
    }

    accumulator.push({
      localMunicipalitySlug: toSlug(entry.localMunicipality),
      townSlug: toSlug(entry.town),
    });
    return accumulator;
  }, []);

  const municipalitySlugs = Array.from(
    new Set(
      canonicalLocations.map((location) => location.localMunicipalitySlug),
    ),
  );

  const canonicalMunicipalityRoutes: MetadataRoute.Sitemap =
    municipalitySlugs.map((localMunicipalitySlug) => ({
      url: `${baseUrl}/areas/limpopo/vhembe/${localMunicipalitySlug}`,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  const canonicalTownRoutes: MetadataRoute.Sitemap = canonicalLocations.flatMap(
    ({ localMunicipalitySlug, townSlug }) => [
      {
        url: `${baseUrl}/areas/limpopo/vhembe/${localMunicipalitySlug}/${townSlug}`,
        changeFrequency: "weekly" as const,
        priority: 0.75,
      },
      {
        url: `${baseUrl}/for-sale/limpopo/vhembe/${localMunicipalitySlug}/${townSlug}`,
        changeFrequency: "weekly" as const,
        priority: 0.75,
      },
      {
        url: `${baseUrl}/to-rent/limpopo/vhembe/${localMunicipalitySlug}/${townSlug}`,
        changeFrequency: "weekly" as const,
        priority: 0.75,
      },
    ],
  );

  const canonicalSubAreaLocations = canonicalSubAreaEntries.reduce<
    Array<{
      localMunicipalitySlug: string;
      townSlug: string;
      subAreaSlug: string;
    }>
  >((accumulator, entry) => {
    if (!entry.localMunicipality || !entry.subArea) {
      return accumulator;
    }

    accumulator.push({
      localMunicipalitySlug: toSlug(entry.localMunicipality),
      townSlug: toSlug(entry.town),
      subAreaSlug: toSlug(entry.subArea),
    });

    return accumulator;
  }, []);

  const canonicalSubAreaRoutes: MetadataRoute.Sitemap =
    canonicalSubAreaLocations.flatMap(
      ({ localMunicipalitySlug, townSlug, subAreaSlug }) => [
        {
          url: `${baseUrl}/areas/limpopo/vhembe/${localMunicipalitySlug}/${townSlug}/${subAreaSlug}`,
          changeFrequency: "weekly" as const,
          priority: 0.72,
        },
        {
          url: `${baseUrl}/for-sale/limpopo/vhembe/${localMunicipalitySlug}/${townSlug}/${subAreaSlug}`,
          changeFrequency: "weekly" as const,
          priority: 0.72,
        },
        {
          url: `${baseUrl}/to-rent/limpopo/vhembe/${localMunicipalitySlug}/${townSlug}/${subAreaSlug}`,
          changeFrequency: "weekly" as const,
          priority: 0.72,
        },
      ],
    );

  const listingRoutes: MetadataRoute.Sitemap = listingEntries.map(
    (listing) => ({
      url: `${baseUrl}/listing/${listing.id}`,
      lastModified: listing.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    }),
  );

  return [
    ...staticRoutes,
    ...canonicalMunicipalityRoutes,
    ...canonicalTownRoutes,
    ...canonicalSubAreaRoutes,
    ...listingRoutes,
  ];
}
