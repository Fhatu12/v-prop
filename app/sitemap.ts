import type { MetadataRoute } from "next";
import { ListingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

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
      url: `${baseUrl}/disclaimer`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const listingEntries = await prisma.listing
    .findMany({
      where: {
        status: ListingStatus.ACTIVE,
        publishedAt: {
          not: null,
        },
      },
      select: {
        id: true,
        updatedAt: true,
      },
      orderBy: {
        updatedAt: "desc",
      },
    })
    .catch(() => []);

  const listingRoutes: MetadataRoute.Sitemap = listingEntries.map(
    (listing) => ({
      url: `${baseUrl}/listing/${listing.id}`,
      lastModified: listing.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    }),
  );

  return [...staticRoutes, ...listingRoutes];
}
