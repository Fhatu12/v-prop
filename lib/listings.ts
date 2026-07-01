import type { ListingCategory, Prisma, SaleType } from "@prisma/client";
import { ListingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  getLocationSearchTerms,
  legacyTownRouteAliases,
  normalizeMunicipalityName,
  phaseOneVhembeLocations,
  toSlug,
  vhembeDistrict,
  vhembeMunicipalities,
} from "@/lib/vhembe-locations";

export { toSlug } from "@/lib/vhembe-locations";

export type RouteSearchParams = Record<string, string | string[] | undefined>;

export type ListingSort = "newest" | "priceAsc" | "priceDesc";

export type ListingFilters = {
  localMunicipality?: string;
  town?: string;
  subArea?: string;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  propertyType?: string;
  q?: string;
  agentId?: string;
  sort: ListingSort;
  page: number;
};

export type ListingQueryOptions = {
  saleType: SaleType;
  includeCategories?: ListingCategory[];
  excludeCategories?: ListingCategory[];
  locationContext?: {
    province?: string;
    district?: string;
    localMunicipality?: string;
    town?: string;
    subArea?: string;
  };
};

export type ListingWithRelations = Prisma.ListingGetPayload<{
  include: {
    location: true;
    agent: true;
  };
}>;

const pageSize = 6;
const maxRequestedPage = 100;
const townOptionsCacheTtlMs = 5 * 60 * 1000;
let cachedTownOptions: string[] | null = null;
let townOptionsCacheExpiresAt = 0;
const sortValues: ListingSort[] = ["newest", "priceAsc", "priceDesc"];

export function buildPublicLiveListingWhere(
  extraWhere: Prisma.ListingWhereInput = {},
): Prisma.ListingWhereInput {
  return {
    AND: [
      {
        status: ListingStatus.ACTIVE,
      },
      {
        publishedAt: {
          not: null,
        },
      },
      {
        agent: {
          is: {
            ppraVerifiedAt: {
              not: null,
            },
          },
        },
      },
      extraWhere,
    ],
  };
}

function getValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function normalizeLength(
  value: string | undefined,
  maxLength: number,
): string | undefined {
  if (!value) {
    return undefined;
  }

  const normalizedValue = value.trim();
  if (!normalizedValue || normalizedValue.length > maxLength) {
    return undefined;
  }

  return normalizedValue;
}

function parseBoundedInteger(
  rawValue: string | undefined,
  min: number,
  max: number,
): number | undefined {
  if (!rawValue) {
    return undefined;
  }

  const parsedValue = Number.parseInt(rawValue, 10);
  if (Number.isNaN(parsedValue) || parsedValue < min || parsedValue > max) {
    return undefined;
  }

  return parsedValue;
}

function parseAgentId(rawValue: string | undefined): string | undefined {
  const normalizedValue = normalizeLength(rawValue, 40);
  if (!normalizedValue) {
    return undefined;
  }

  return /^[a-z0-9]+$/i.test(normalizedValue) ? normalizedValue : undefined;
}

function parseSort(rawValue: string | undefined): ListingSort {
  if (!rawValue) {
    return "newest";
  }

  return sortValues.includes(rawValue as ListingSort)
    ? (rawValue as ListingSort)
    : "newest";
}

export function parseListingFilters(
  searchParams: RouteSearchParams,
): ListingFilters {
  const rawPage = parseBoundedInteger(
    getValue(searchParams.page),
    1,
    maxRequestedPage,
  );
  const currentPage = rawPage && rawPage > 0 ? rawPage : 1;

  return {
    localMunicipality: normalizeLength(
      getValue(searchParams.localMunicipality),
      80,
    ),
    town: normalizeLength(getValue(searchParams.town), 80),
    subArea: normalizeLength(getValue(searchParams.subArea), 80),
    minPrice: parseBoundedInteger(
      getValue(searchParams.minPrice),
      0,
      1000000000,
    ),
    maxPrice: parseBoundedInteger(
      getValue(searchParams.maxPrice),
      0,
      1000000000,
    ),
    bedrooms: parseBoundedInteger(getValue(searchParams.bedrooms), 0, 30),
    propertyType: normalizeLength(getValue(searchParams.propertyType), 80),
    q: normalizeLength(getValue(searchParams.q), 120),
    agentId: parseAgentId(getValue(searchParams.agentId)),
    sort: parseSort(getValue(searchParams.sort)),
    page: currentPage,
  };
}

function mapSortToOrder(
  sort: ListingSort,
): Prisma.ListingOrderByWithRelationInput[] {
  if (sort === "priceAsc") {
    return [{ price: "asc" }, { createdAt: "desc" }];
  }

  if (sort === "priceDesc") {
    return [{ price: "desc" }, { createdAt: "desc" }];
  }

  return [{ createdAt: "desc" }];
}

function buildWhereClause(
  queryOptions: ListingQueryOptions,
  filters: ListingFilters,
): Prisma.ListingWhereInput {
  const whereClause: Prisma.ListingWhereInput = buildPublicLiveListingWhere({
    saleType: queryOptions.saleType,
  });

  if (queryOptions.includeCategories?.length) {
    whereClause.category = { in: queryOptions.includeCategories };
  } else if (queryOptions.excludeCategories?.length) {
    whereClause.category = { notIn: queryOptions.excludeCategories };
  }

  const locationFilter: Prisma.LocationWhereInput = {};

  if (queryOptions.locationContext?.province) {
    locationFilter.province = queryOptions.locationContext.province;
  }

  if (queryOptions.locationContext?.district) {
    locationFilter.district = queryOptions.locationContext.district;
  }

  if (queryOptions.locationContext?.localMunicipality) {
    locationFilter.localMunicipality =
      normalizeMunicipalityName(queryOptions.locationContext.localMunicipality);
  } else if (filters.localMunicipality) {
    locationFilter.localMunicipality = normalizeMunicipalityName(
      filters.localMunicipality,
    );
  }

  if (queryOptions.locationContext?.town) {
    locationFilter.town = queryOptions.locationContext.town;
  } else if (filters.town) {
    locationFilter.town = filters.town;
  }

  if (queryOptions.locationContext?.subArea) {
    locationFilter.subArea = queryOptions.locationContext.subArea;
  } else if (filters.subArea) {
    locationFilter.subArea = filters.subArea;
  }

  if (Object.keys(locationFilter).length > 0) {
    whereClause.location = {
      is: locationFilter,
    };
  }

  if (filters.propertyType) {
    whereClause.propertyType = filters.propertyType;
  }

  if (filters.agentId) {
    whereClause.agentId = filters.agentId;
  }

  if (filters.bedrooms !== undefined) {
    whereClause.bedrooms = {
      gte: filters.bedrooms,
    };
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const priceFilter: Prisma.IntFilter = {};

    if (filters.minPrice !== undefined) {
      priceFilter.gte = filters.minPrice;
    }

    if (filters.maxPrice !== undefined) {
      priceFilter.lte = filters.maxPrice;
    }

    whereClause.price = priceFilter;
  }

  if (filters.q) {
    const locationSearchTerms = getLocationSearchTerms(filters.q);
    whereClause.OR = [
      ...locationSearchTerms.flatMap<Prisma.ListingWhereInput>((term) => [
        {
          title: {
            contains: term,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: term,
            mode: "insensitive",
          },
        },
        {
          addressText: {
            contains: term,
            mode: "insensitive",
          },
        },
        {
          location: {
            is: {
              localMunicipality: {
                contains: term,
                mode: "insensitive",
              },
            },
          },
        },
        {
          location: {
            is: {
              town: {
                contains: term,
                mode: "insensitive",
              },
            },
          },
        },
        {
          location: {
            is: {
              area: {
                contains: term,
                mode: "insensitive",
              },
            },
          },
        },
        {
          location: {
            is: {
              subArea: {
                contains: term,
                mode: "insensitive",
              },
            },
          },
        },
      ]),
    ];
  }

  return whereClause;
}

export async function getListingResults(
  queryOptions: ListingQueryOptions,
  searchParams: RouteSearchParams,
): Promise<{
  listings: ListingWithRelations[];
  filters: ListingFilters;
  pagination: {
    page: number;
    totalPages: number;
    totalCount: number;
    pageSize: number;
  };
}> {
  const filters = parseListingFilters(searchParams);
  const whereClause = buildWhereClause(queryOptions, filters);
  const totalCount = await prisma.listing.count({ where: whereClause });
  const totalPages = Math.min(
    Math.max(1, Math.ceil(totalCount / pageSize)),
    maxRequestedPage,
  );
  const page = Math.min(filters.page, totalPages);

  const listings = await prisma.listing.findMany({
    where: whereClause,
    include: {
      location: true,
      agent: true,
      listingImages: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      },
    },
    orderBy: mapSortToOrder(filters.sort),
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return {
    listings,
    filters: {
      ...filters,
      page,
    },
    pagination: {
      page,
      totalPages,
      totalCount,
      pageSize,
    },
  };
}

export function buildPageHref(
  pathname: string,
  searchParams: RouteSearchParams,
  page: number,
): string {
  const urlSearchParams = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (key === "page") {
      return;
    }

    const nextValue = getValue(value)?.trim();
    if (nextValue) {
      urlSearchParams.set(key, nextValue);
    }
  });

  if (page > 1) {
    urlSearchParams.set("page", String(page));
  }

  const queryString = urlSearchParams.toString();
  return queryString ? `${pathname}?${queryString}` : pathname;
}

export type TownRouteMapEntry = {
  province: string;
  district: string;
  localMunicipality?: string;
  localMunicipalitySlug?: string;
  town: string;
  provinceSlug: string;
  districtSlug: string;
  townSlug: string;
};

export type VhembeLocalMunicipalityDirectoryEntry = {
  localMunicipality: string;
  localMunicipalitySlug: string;
  listingCount: number;
  townCount: number;
};

export type VhembeTownDirectoryEntry = {
  localMunicipality: string;
  localMunicipalitySlug: string;
  town: string;
  townSlug: string;
  listingCount: number;
};

export type VhembeSubAreaDirectoryEntry = {
  localMunicipality: string;
  localMunicipalitySlug: string;
  town: string;
  townSlug: string;
  subArea: string;
  subAreaSlug: string;
  forSaleCount: number;
  toRentCount: number;
  totalCount: number;
};

export type VhembeLocationSelectorData = {
  localMunicipalityOptions: LocalMunicipalityOption[];
  townOptionsByMunicipality: Record<string, string[]>;
  subAreaOptionsByLocation: Record<string, SubAreaOption[]>;
};

export type LocalMunicipalityOption = {
  localMunicipality: string;
  count: number;
};

export type SubAreaOption = {
  subArea: string;
  count: number;
};

export function buildAreaPath(
  basePath: "/for-sale" | "/to-rent",
  routeEntry: TownRouteMapEntry,
): string {
  return `${basePath}/${routeEntry.provinceSlug}/${routeEntry.districtSlug}/${routeEntry.townSlug}`;
}

export async function getTownOptions(): Promise<string[]> {
  const now = Date.now();
  if (cachedTownOptions && now < townOptionsCacheExpiresAt) {
    return cachedTownOptions;
  }

  const locations = await prisma.location.findMany({
    where: {
      province: vhembeDistrict.province,
      district: vhembeDistrict.district,
      isSelectable: true,
      isBrowseLanding: true,
      subArea: null,
    },
    select: {
      town: true,
    },
    distinct: ["town"],
    orderBy: {
      town: "asc",
    },
  });

  const towns =
    locations.length > 0
      ? locations.map((location) => location.town)
      : phaseOneVhembeLocations
          .filter((location) => location.isBrowseLanding !== false)
          .map((location) => location.town);
  cachedTownOptions = towns;
  townOptionsCacheExpiresAt = now + townOptionsCacheTtlMs;

  return towns;
}

export async function getAreaDrilldown(): Promise<Record<string, string[]>> {
  const locations = await prisma.location.findMany({
    where: {
      listings: {
        some: buildPublicLiveListingWhere(),
      },
    },
    select: {
      town: true,
      area: true,
    },
    orderBy: [{ town: "asc" }, { area: "asc" }],
  });

  return locations.reduce<Record<string, string[]>>((accumulator, location) => {
    if (!accumulator[location.town]) {
      accumulator[location.town] = [];
    }

    if (!accumulator[location.town].includes(location.area)) {
      accumulator[location.town].push(location.area);
    }

    return accumulator;
  }, {});
}

export async function getTownRouteMap(): Promise<
  Record<string, TownRouteMapEntry>
> {
  const locations = await prisma.location.findMany({
    where: {
      province: vhembeDistrict.province,
      district: vhembeDistrict.district,
      isSelectable: true,
      isBrowseLanding: true,
      subArea: null,
    },
    select: {
      province: true,
      district: true,
      localMunicipality: true,
      town: true,
    },
    distinct: ["province", "district", "town"],
    orderBy: [{ town: "asc" }],
  });

  const routeLocations =
    locations.length > 0
      ? locations
      : phaseOneVhembeLocations
          .filter((location) => location.isBrowseLanding !== false)
          .map((location) => ({
            province: vhembeDistrict.province,
            district: vhembeDistrict.district,
            localMunicipality: location.municipality,
            town: location.town,
          }));

  return routeLocations.reduce<Record<string, TownRouteMapEntry>>(
    (accumulator, location) => {
      if (!accumulator[location.town]) {
        const localMunicipality = normalizeMunicipalityName(
          location.localMunicipality,
        );
        accumulator[location.town] = {
          province: location.province,
          district: location.district,
          localMunicipality: localMunicipality || undefined,
          localMunicipalitySlug: localMunicipality
            ? toSlug(localMunicipality)
            : undefined,
          town: location.town,
          provinceSlug: toSlug(location.province),
          districtSlug: toSlug(location.district),
          townSlug: toSlug(location.town),
        };
      }

      return accumulator;
    },
    {},
  );
}

export async function getVhembeTownDirectory(): Promise<TownRouteMapEntry[]> {
  const townRouteMap = await getTownRouteMap();

  return Object.values(townRouteMap)
    .filter(
      (entry) =>
        entry.province.toLowerCase() === "limpopo" &&
        entry.district.toLowerCase() === "vhembe",
    )
    .sort((left, right) => left.town.localeCompare(right.town));
}

export async function getVhembeLocalMunicipalityDirectory(): Promise<
  VhembeLocalMunicipalityDirectoryEntry[]
> {
  const locations = await prisma.location
    .findMany({
      where: {
        province: vhembeDistrict.province,
        district: vhembeDistrict.district,
        localMunicipality: {
          not: null,
        },
        isSelectable: true,
        isBrowseLanding: true,
        subArea: null,
      },
      select: {
        localMunicipality: true,
        town: true,
      },
      distinct: ["localMunicipality", "town"],
      orderBy: [{ localMunicipality: "asc" }, { town: "asc" }],
    })
    .catch(() => []);

  const listingLocations = await prisma.listing.findMany({
    where: buildPublicLiveListingWhere({
      location: {
        is: {
          province: vhembeDistrict.province,
          district: vhembeDistrict.district,
          localMunicipality: {
            not: null,
          },
        },
      },
    }),
    select: {
      location: {
        select: {
          localMunicipality: true,
        },
      },
    },
  });

  const townSetsByMunicipality = new Map<string, Set<string>>();
  vhembeMunicipalities.forEach((municipality) => {
    townSetsByMunicipality.set(municipality.name, new Set());
  });

  if (locations.length === 0) {
    phaseOneVhembeLocations
      .filter((location) => location.isBrowseLanding !== false)
      .forEach((location) => {
        townSetsByMunicipality
          .get(location.municipality)
          ?.add(location.town);
      });
  }

  locations.forEach((location) => {
    const localMunicipality = normalizeMunicipalityName(
      location.localMunicipality,
    );
    if (!localMunicipality) {
      return;
    }

    const towns = townSetsByMunicipality.get(localMunicipality);
    if (towns) {
      towns.add(location.town);
      return;
    }

    townSetsByMunicipality.set(localMunicipality, new Set([location.town]));
  });

  const listingCountsByMunicipality = listingLocations.reduce<
    Record<string, number>
  >((accumulator, listing) => {
    const localMunicipality = normalizeMunicipalityName(
      listing.location.localMunicipality,
    );
    if (!localMunicipality) {
      return accumulator;
    }

    accumulator[localMunicipality] = (accumulator[localMunicipality] ?? 0) + 1;
    return accumulator;
  }, {});

  return Array.from(townSetsByMunicipality.entries())
    .map(([localMunicipality, towns]) => ({
      localMunicipality,
      localMunicipalitySlug: toSlug(localMunicipality),
      listingCount: listingCountsByMunicipality[localMunicipality] ?? 0,
      townCount: towns.size,
    }))
    .sort((left, right) =>
      left.localMunicipality.localeCompare(right.localMunicipality),
    );
}

export async function resolveVhembeLocalMunicipalityBySlug(
  localMunicipalitySlug: string,
): Promise<VhembeLocalMunicipalityDirectoryEntry | null> {
  const municipalities = await getVhembeLocalMunicipalityDirectory();
  const matchedMunicipality = municipalities.find(
    (entry) =>
      entry.localMunicipalitySlug === localMunicipalitySlug.toLowerCase(),
  );

  return matchedMunicipality ?? null;
}

export async function getVhembeTownDirectoryByLocalMunicipality(
  localMunicipalitySlug: string,
): Promise<VhembeTownDirectoryEntry[]> {
  const locations = await prisma.location.findMany({
    where: {
      province: vhembeDistrict.province,
      district: vhembeDistrict.district,
      localMunicipality: {
        not: null,
      },
      isSelectable: true,
      isBrowseLanding: true,
      subArea: null,
    },
    select: {
      localMunicipality: true,
      town: true,
    },
    distinct: ["localMunicipality", "town"],
    orderBy: [{ town: "asc" }],
  });
  const canonicalLocations =
    locations.length > 0
      ? locations
      : phaseOneVhembeLocations
          .filter((location) => location.isBrowseLanding !== false)
          .map((location) => ({
            localMunicipality: location.municipality,
            town: location.town,
          }));

  const localMunicipality = canonicalLocations.find(
    (location) =>
      location.localMunicipality &&
      toSlug(normalizeMunicipalityName(location.localMunicipality)) ===
        localMunicipalitySlug.toLowerCase(),
  )?.localMunicipality;

  if (!localMunicipality) {
    return [];
  }

  const localMunicipalityTowns = locations
    .filter((location) => location.localMunicipality === localMunicipality)
    .map((location) => location.town);

  const fallbackMunicipalityTowns = phaseOneVhembeLocations
    .filter((location) => location.municipality === localMunicipality)
    .map((location) => location.town);
  const townsForMunicipality =
    localMunicipalityTowns.length > 0
      ? localMunicipalityTowns
      : fallbackMunicipalityTowns;

  const townListingLocations = await prisma.listing.findMany({
    where: buildPublicLiveListingWhere({
      location: {
        is: {
          province: "Limpopo",
          district: vhembeDistrict.district,
          localMunicipality: normalizeMunicipalityName(localMunicipality),
        },
      },
    }),
    select: {
      location: {
        select: {
          town: true,
        },
      },
    },
  });

  const listingCountsByTown = townListingLocations.reduce<
    Record<string, number>
  >((accumulator, listing) => {
    const town = listing.location.town;
    accumulator[town] = (accumulator[town] ?? 0) + 1;
    return accumulator;
  }, {});

  return townsForMunicipality
    .map((town) => ({
      localMunicipality: normalizeMunicipalityName(localMunicipality),
      localMunicipalitySlug: toSlug(
        normalizeMunicipalityName(localMunicipality),
      ),
      town,
      townSlug: toSlug(town),
      listingCount: listingCountsByTown[town] ?? 0,
    }))
    .sort((left, right) => left.town.localeCompare(right.town));
}

export async function resolveVhembeTownByMunicipalitySlugs(
  localMunicipalitySlug: string,
  townSlug: string,
): Promise<VhembeTownDirectoryEntry | null> {
  const legacyRoute =
    legacyTownRouteAliases[
      `${localMunicipalitySlug.toLowerCase()}/${townSlug.toLowerCase()}`
    ];
  if (legacyRoute) {
    return resolveVhembeTownByMunicipalitySlugs(
      legacyRoute.localMunicipalitySlug,
      legacyRoute.townSlug,
    );
  }

  const towns = await getVhembeTownDirectoryByLocalMunicipality(
    localMunicipalitySlug,
  );
  const matchedTown = towns.find(
    (entry) => entry.townSlug === townSlug.toLowerCase(),
  );

  return matchedTown ?? null;
}

export async function getVhembeSubAreaDirectoryByLocation(
  localMunicipality: string,
  town: string,
): Promise<VhembeSubAreaDirectoryEntry[]> {
  const [subAreaLocations, listingRows] = await Promise.all([
    prisma.location.findMany({
      where: {
        province: vhembeDistrict.province,
        district: vhembeDistrict.district,
        localMunicipality: normalizeMunicipalityName(localMunicipality),
        town,
        subArea: {
          not: null,
        },
        isSelectable: true,
      },
      select: {
        subArea: true,
      },
      distinct: ["subArea"],
      orderBy: [{ subArea: "asc" }],
    }),
    prisma.listing.findMany({
      where: buildPublicLiveListingWhere({
        location: {
          is: {
          province: "Limpopo",
          district: "Vhembe",
          localMunicipality: normalizeMunicipalityName(localMunicipality),
          town,
          subArea: {
            not: null,
            },
          },
        },
      }),
      select: {
        saleType: true,
        location: {
          select: {
            subArea: true,
          },
        },
      },
    }),
  ]);

  const countsBySubArea = listingRows.reduce<
    Record<string, { forSaleCount: number; toRentCount: number }>
  >((accumulator, listing) => {
    const subArea = listing.location.subArea;
    if (!subArea) {
      return accumulator;
    }

    const currentCounts = accumulator[subArea] ?? {
      forSaleCount: 0,
      toRentCount: 0,
    };
    if (listing.saleType === "FOR_SALE") {
      currentCounts.forSaleCount += 1;
    } else {
      currentCounts.toRentCount += 1;
    }

    accumulator[subArea] = currentCounts;
    return accumulator;
  }, {});

  return subAreaLocations
    .reduce<VhembeSubAreaDirectoryEntry[]>((accumulator, location) => {
      if (!location.subArea) {
        return accumulator;
      }

      const subAreaCounts = countsBySubArea[location.subArea] ?? {
        forSaleCount: 0,
        toRentCount: 0,
      };

      accumulator.push({
        localMunicipality,
        localMunicipalitySlug: toSlug(normalizeMunicipalityName(localMunicipality)),
        town,
        townSlug: toSlug(town),
        subArea: location.subArea,
        subAreaSlug: toSlug(location.subArea),
        forSaleCount: subAreaCounts.forSaleCount,
        toRentCount: subAreaCounts.toRentCount,
        totalCount: subAreaCounts.forSaleCount + subAreaCounts.toRentCount,
      });

      return accumulator;
    }, [])
    .sort((left, right) => left.subArea.localeCompare(right.subArea));
}

export async function resolveVhembeSubAreaBySlugs(
  localMunicipalitySlug: string,
  townSlug: string,
  subAreaSlug: string,
): Promise<VhembeSubAreaDirectoryEntry | null> {
  const townEntry = await resolveVhembeTownByMunicipalitySlugs(
    localMunicipalitySlug,
    townSlug,
  );
  if (!townEntry) {
    return null;
  }

  const subAreas = await getVhembeSubAreaDirectoryByLocation(
    townEntry.localMunicipality,
    townEntry.town,
  );
  const matchedSubArea = subAreas.find(
    (entry) => entry.subAreaSlug === subAreaSlug.toLowerCase(),
  );

  return matchedSubArea ?? null;
}

export async function resolveTownBySlug(
  townSlug: string,
): Promise<TownRouteMapEntry | null> {
  const townRouteMap = await getTownRouteMap();
  const matchedEntry = Object.values(townRouteMap).find(
    (entry) => entry.townSlug === townSlug.toLowerCase(),
  );

  return matchedEntry ?? null;
}

export async function getLocalMunicipalityOptions(): Promise<
  LocalMunicipalityOption[]
> {
  const locations = await prisma.location.findMany({
    where: {
      province: vhembeDistrict.province,
      district: vhembeDistrict.district,
      localMunicipality: {
        not: null,
      },
      isSelectable: true,
      isBrowseLanding: true,
      subArea: null,
    },
    select: {
      localMunicipality: true,
      town: true,
    },
    distinct: ["localMunicipality", "town"],
    orderBy: [{ localMunicipality: "asc" }, { town: "asc" }],
  });

  const countsByMunicipality = locations.reduce<Record<string, Set<string>>>(
    (accumulator, location) => {
      const localMunicipality = normalizeMunicipalityName(
        location.localMunicipality,
      );
      if (!localMunicipality) {
        return accumulator;
      }

      if (!accumulator[localMunicipality]) {
        accumulator[localMunicipality] = new Set<string>();
      }

      accumulator[localMunicipality].add(location.town);
      return accumulator;
    },
    {},
  );

  vhembeMunicipalities.forEach((municipality) => {
    if (!countsByMunicipality[municipality.name]) {
      countsByMunicipality[municipality.name] = new Set<string>();
    }
  });

  return Object.entries(countsByMunicipality)
    .map(([localMunicipality, towns]) => ({
      localMunicipality,
      count: towns.size,
    }))
    .sort((left, right) =>
      left.localMunicipality.localeCompare(right.localMunicipality),
    );
}

export async function getSubAreaOptions(
  localMunicipality: string,
  town: string,
): Promise<SubAreaOption[]> {
  if (!localMunicipality || !town) {
    return [];
  }

  const [subAreaLocations, listingRows] = await Promise.all([
    prisma.location.findMany({
      where: {
        province: vhembeDistrict.province,
        district: vhembeDistrict.district,
        localMunicipality: normalizeMunicipalityName(localMunicipality),
        town,
        subArea: {
          not: null,
        },
        isSelectable: true,
      },
      select: {
        subArea: true,
      },
      distinct: ["subArea"],
      orderBy: [{ subArea: "asc" }],
    }),
    prisma.listing.findMany({
      where: buildPublicLiveListingWhere({
        location: {
          is: {
            localMunicipality: normalizeMunicipalityName(localMunicipality),
            town,
            subArea: {
              not: null,
            },
          },
        },
      }),
      select: {
        location: {
          select: {
            subArea: true,
          },
        },
      },
    }),
  ]);

  const listingCounts = listingRows.reduce<Record<string, number>>(
    (accumulator, listing) => {
      const subArea = listing.location.subArea;
      if (!subArea) {
        return accumulator;
      }

      accumulator[subArea] = (accumulator[subArea] ?? 0) + 1;
      return accumulator;
    },
    {},
  );

  return subAreaLocations.reduce<SubAreaOption[]>((accumulator, location) => {
    if (!location.subArea) {
      return accumulator;
    }

    accumulator.push({
      subArea: location.subArea,
      count: listingCounts[location.subArea] ?? 0,
    });
    return accumulator;
  }, []);
}

export async function getVhembeLocationSelectorData(): Promise<VhembeLocationSelectorData> {
  const [localMunicipalityOptions, townEntries] = await Promise.all([
    getLocalMunicipalityOptions(),
    getVhembeTownDirectory(),
  ]);
  const townOptionsByMunicipality = townEntries.reduce<Record<string, string[]>>(
    (accumulator, entry) => {
      if (!entry.localMunicipality) {
        return accumulator;
      }

      if (!accumulator[entry.localMunicipality]) {
        accumulator[entry.localMunicipality] = [];
      }

      if (!accumulator[entry.localMunicipality].includes(entry.town)) {
        accumulator[entry.localMunicipality].push(entry.town);
      }

      return accumulator;
    },
    {},
  );

  Object.keys(townOptionsByMunicipality).forEach((municipality) => {
    townOptionsByMunicipality[municipality].sort((left, right) =>
      left.localeCompare(right),
    );
  });

  const subAreaOptionsEntries = await Promise.all(
    townEntries
      .filter((entry) => Boolean(entry.localMunicipality))
      .map(async (entry) => {
        const subAreaOptions = await getSubAreaOptions(
          entry.localMunicipality as string,
          entry.town,
        );
        return {
          key: `${entry.localMunicipality}|${entry.town}`,
          options: subAreaOptions,
        };
      }),
  );

  return {
    localMunicipalityOptions,
    townOptionsByMunicipality,
    subAreaOptionsByLocation: Object.fromEntries(
      subAreaOptionsEntries.map((entry) => [entry.key, entry.options]),
    ),
  };
}

export async function resolveLocationFromSlugs(
  provinceSlug: string,
  districtSlug: string,
  townSlug: string,
): Promise<{ province: string; district: string; town: string } | null> {
  const locations = await prisma.location.findMany({
    select: {
      province: true,
      district: true,
      town: true,
    },
    distinct: ["province", "district", "town"],
  });

  const matchedLocation = locations.find(
    (location) =>
      toSlug(location.province) === provinceSlug &&
      toSlug(location.district) === districtSlug &&
      toSlug(location.town) === townSlug,
  );

  return matchedLocation ?? null;
}
