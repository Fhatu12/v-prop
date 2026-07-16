import { existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import {
  assertPreviewRefreshApplyAllowed,
  assertPreviewRefreshEnvironmentAllowed,
} from "./seed-safety";
import {
  buildSyntheticBaselineSnapshot,
  getSyntheticLocationKey,
  type SyntheticBaselineListing,
  type SyntheticBaselineLocation,
  type SyntheticBaselineSnapshot,
} from "./synthetic-baseline";

const loadEnvFile = (
  process as NodeJS.Process & { loadEnvFile?: (path?: string) => void }
).loadEnvFile;

if (existsSync(".env.local")) {
  loadEnvFile?.(".env.local");
} else if (existsSync(".env")) {
  loadEnvFile?.(".env");
}

const prisma = new PrismaClient();
const syntheticDomain = "@synthetic.vprop.test";
const syntheticListingDescriptionPrefix =
  "Synthetic demo listing for local QA only. Not a real property.";
const syntheticDevelopmentNamePrefix = "Synthetic Demo ";
const basicPlanTier = "BASIC";
const legacySeedPrefix = "/images" + "/" + "seed/";
const previewRefreshTransactionTimeoutEnvKey =
  "PRISMA_PREVIEW_REFRESH_TRANSACTION_TIMEOUT_MS";
const defaultPreviewRefreshTransactionTimeoutMs = 180_000;
const minimumPreviewRefreshTransactionTimeoutMs = 15_000;
const maximumPreviewRefreshTransactionTimeoutMs = 300_000;
const defaultPreviewRefreshTransactionMaxWaitMs = 30_000;

type CurrentAgent = {
  id: string;
  email: string;
  name: string;
  phone: string;
  agencyName: string;
  avatarUrl: string | null;
  ppraVerifiedAt: Date | null;
};

type CurrentLocation = {
  id: string;
  province: string;
  district: string;
  localMunicipality: string | null;
  town: string;
  area: string;
  subArea: string | null;
  locationType: string;
  locationScope: string;
  canonicalName: string | null;
  canonicalSlug: string | null;
  parentId: string | null;
  municipalityCode: string | null;
  districtCode: string | null;
  sourceLabel: string | null;
  deferredReason: string | null;
  legacySlugs: unknown;
  isCanonical: boolean;
  isSelectable: boolean;
  isBrowseLanding: boolean;
  aliases: Array<{ name: string; slug: string; kind: string }>;
};

type CurrentListing = {
  id: string;
  title: string;
  description: string;
  price: number;
  saleType: string;
  category: string;
  propertyType: string;
  bedrooms: number | null;
  bathrooms: number | null;
  parking: number | null;
  erfSize: number | null;
  floorSize: number | null;
  addressText: string;
  lat: number | null;
  lng: number | null;
  images: unknown;
  featured: boolean;
  publishedAt: Date | null;
  status: string;
  reviewNote: string | null;
  reviewedAt: Date | null;
  reviewedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  agent: { email: string };
  location: {
    province: string;
    district: string;
    localMunicipality: string | null;
    town: string;
    area: string;
    subArea: string | null;
  };
  listingImages: Array<{ id: string; url: string; sortOrder: number }>;
};

type CurrentDevelopment = {
  id: string;
  name: string;
  town: string;
  area: string | null;
  description: string;
  priceFrom: number | null;
};

type CurrentSubscriptionPlan = {
  id: string;
  tier: string;
  name: string;
  priceCents: number;
  stripePriceId: string;
  subscriptionCount: number;
};

type PreviewRefreshState = {
  agents: CurrentAgent[];
  locations: CurrentLocation[];
  listings: CurrentListing[];
  developments: CurrentDevelopment[];
  subscriptionPlans: CurrentSubscriptionPlan[];
  auditLogCount: number;
  leadCount: number;
};

export type PreviewRefreshTransactionConfig = {
  timeoutMs: number;
  maxWaitMs: number;
  timeoutSource: "default" | "env";
  maxWaitSource: "default";
};

type SchemaCheck = {
  ok: boolean;
  issues: string[];
};

type PreviewRefreshCounts = Record<
  string,
  {
    create: number;
    update: number;
    preserve: number;
    delete: number;
  }
>;

export type PreviewRefreshPlan = {
  ok: boolean;
  schema: SchemaCheck;
  unknownRows: string[];
  counts: PreviewRefreshCounts;
  expected: SyntheticBaselineSnapshot;
  state: PreviewRefreshState;
  ownedListingIdsToDelete: string[];
  existingAgentIdByEmail: Map<string, string>;
  existingLocationIdByKey: Map<string, string>;
  existingListingIdByStableKey: Map<string, string>;
  existingDevelopmentIdByName: Map<string, string>;
};

type ListingOwnershipCheck =
  | { owned: true }
  | {
      owned: false;
      reason: "title-mismatch" | "agent-mismatch" | "location-mismatch";
    };

function makeCounts(): PreviewRefreshCounts {
  return {
    agents: { create: 0, update: 0, preserve: 0, delete: 0 },
    locations: { create: 0, update: 0, preserve: 0, delete: 0 },
    listings: { create: 0, update: 0, preserve: 0, delete: 0 },
    listingImages: { create: 0, update: 0, preserve: 0, delete: 0 },
    developments: { create: 0, update: 0, preserve: 0, delete: 0 },
    subscriptionPlans: { create: 0, update: 0, preserve: 0, delete: 0 },
  };
}

function hasSyntheticAgentMarker(email: string) {
  return email.trim().toLowerCase().endsWith(syntheticDomain);
}

function getLocationKey(location: {
  province: string;
  district: string;
  localMunicipality: string | null;
  town: string;
  area: string;
  subArea: string | null;
}) {
  return getSyntheticLocationKey({
    province: location.province,
    district: location.district,
    localMunicipality: location.localMunicipality ?? "",
    town: location.town,
    area: location.area,
    subArea: location.subArea,
  });
}

function hasSyntheticListingMarker(listing: CurrentListing) {
  return (
    listing.title.startsWith("Synthetic Demo:") ||
    listing.description.startsWith(syntheticListingDescriptionPrefix) ||
    listing.addressText.includes(" Demo Street, ") ||
    hasSyntheticAgentMarker(listing.agent.email)
  );
}

function hasSyntheticDevelopmentMarker(development: CurrentDevelopment) {
  return development.name.startsWith(syntheticDevelopmentNamePrefix);
}

function toLegacySlugJson(value: unknown) {
  return JSON.stringify(value ?? []);
}

function sameStringArray(actual: string[], expected: string[]) {
  return JSON.stringify(actual) === JSON.stringify(expected);
}

function getListingImageUrls(listing: CurrentListing) {
  return listing.listingImages
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((image) => image.url);
}

function getListingImageFallback(listing: CurrentListing) {
  if (!Array.isArray(listing.images)) {
    return [];
  }

  return listing.images.filter((value): value is string => typeof value === "string");
}

function readBoundedIntegerOverride(options: {
  env: Record<string, string | undefined>;
  key: string;
  defaultValue: number;
  minimum: number;
  maximum: number;
  label: string;
}): { value: number; source: "default" | "env" } {
  const rawValue = options.env[options.key];
  if (rawValue === undefined) {
    return {
      value: options.defaultValue,
      source: "default",
    };
  }

  const trimmedValue = rawValue.trim();
  if (trimmedValue !== rawValue || !/^\d+$/.test(trimmedValue)) {
    throw new Error(
      `${options.key} must be a whole-number millisecond value for ${options.label}.`,
    );
  }

  const parsedValue = Number.parseInt(trimmedValue, 10);
  if (!Number.isSafeInteger(parsedValue)) {
    throw new Error(
      `${options.key} must be a safe integer millisecond value for ${options.label}.`,
    );
  }

  if (parsedValue <= 0) {
    throw new Error(
      `${options.key} must be greater than zero for ${options.label}.`,
    );
  }

  if (parsedValue < options.minimum) {
    throw new Error(
      `${options.key} must be at least ${options.minimum} ms for ${options.label}.`,
    );
  }

  if (parsedValue > options.maximum) {
    throw new Error(
      `${options.key} must be at most ${options.maximum} ms for ${options.label}.`,
    );
  }

  return {
    value: parsedValue,
    source: "env",
  };
}

export function getPreviewRefreshTransactionConfig(
  env: Record<string, string | undefined> = process.env,
): PreviewRefreshTransactionConfig {
  const timeoutOverride = readBoundedIntegerOverride({
    env,
    key: previewRefreshTransactionTimeoutEnvKey,
    defaultValue: defaultPreviewRefreshTransactionTimeoutMs,
    minimum: minimumPreviewRefreshTransactionTimeoutMs,
    maximum: maximumPreviewRefreshTransactionTimeoutMs,
    label: "preview refresh interactive transaction timeout",
  });

  return {
    timeoutMs: timeoutOverride.value,
    maxWaitMs: defaultPreviewRefreshTransactionMaxWaitMs,
    timeoutSource: timeoutOverride.source,
    maxWaitSource: "default",
  };
}

function checkListingOwnership(
  listing: CurrentListing,
  expected: SyntheticBaselineListing,
): ListingOwnershipCheck {
  if (listing.title !== expected.title) {
    return {
      owned: false,
      reason: "title-mismatch",
    };
  }

  if (listing.agent.email !== expected.agentEmail) {
    return {
      owned: false,
      reason: "agent-mismatch",
    };
  }

  if (getLocationKey(listing.location) !== expected.locationKey) {
    return {
      owned: false,
      reason: "location-mismatch",
    };
  }

  return { owned: true };
}

function sameListing(listing: CurrentListing, expected: SyntheticBaselineListing) {
  return (
    listing.title === expected.title &&
    listing.description === expected.description &&
    listing.price === expected.price &&
    listing.saleType === expected.saleType &&
    listing.category === expected.category &&
    listing.propertyType === expected.propertyType &&
    listing.bedrooms === expected.bedrooms &&
    listing.bathrooms === expected.bathrooms &&
    listing.parking === expected.parking &&
    listing.erfSize === expected.erfSize &&
    listing.floorSize === expected.floorSize &&
    listing.addressText === expected.addressText &&
    listing.lat === expected.lat &&
    listing.lng === expected.lng &&
    sameStringArray(getListingImageFallback(listing), expected.images) &&
    sameStringArray(getListingImageUrls(listing), expected.images) &&
    listing.featured === expected.featured &&
    String(listing.status) === String(expected.status) &&
    String(listing.saleType) === String(expected.saleType) &&
    String(listing.category) === String(expected.category) &&
    listing.agent.email === expected.agentEmail &&
    getLocationKey(listing.location) === expected.locationKey &&
    listing.reviewNote === null &&
    listing.reviewedAt === null &&
    listing.reviewedBy === null
  );
}

function sameLocation(
  location: CurrentLocation,
  expected: SyntheticBaselineLocation,
  expectedParentId: string | null,
) {
  const actualAliases = location.aliases
    .map((alias) => `${alias.kind}:${alias.slug}:${alias.name}`)
    .sort();
  const expectedAliases = expected.metadata.aliases
    .map((alias) => `${alias.kind}:${alias.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}:${alias.name}`)
    .sort();

  return (
    location.province === expected.province &&
    location.district === expected.district &&
    location.localMunicipality === expected.localMunicipality &&
    location.town === expected.town &&
    location.area === expected.area &&
    location.subArea === expected.subArea &&
    String(location.locationType) === String(expected.metadata.locationType) &&
    String(location.locationScope) === String(expected.metadata.locationScope) &&
    location.canonicalName === expected.metadata.canonicalName &&
    location.canonicalSlug === expected.metadata.canonicalSlug &&
    location.parentId === expectedParentId &&
    location.municipalityCode === expected.metadata.municipalityCode &&
    location.districtCode === expected.metadata.districtCode &&
    location.sourceLabel === expected.metadata.sourceLabel &&
    location.deferredReason === expected.metadata.deferredReason &&
    toLegacySlugJson(location.legacySlugs) ===
      JSON.stringify(expected.metadata.legacySlugs) &&
    location.isCanonical === expected.metadata.isCanonical &&
    location.isSelectable === expected.metadata.isSelectable &&
    location.isBrowseLanding === expected.metadata.isBrowseLanding &&
    JSON.stringify(actualAliases) === JSON.stringify(expectedAliases)
  );
}

function sameDevelopment(
  development: CurrentDevelopment,
  expected: SyntheticBaselineSnapshot["developments"][number],
) {
  return (
    development.name === expected.name &&
    development.town === expected.town &&
    (development.area ?? null) === expected.area &&
    development.description === expected.description &&
    development.priceFrom === expected.priceFrom
  );
}

function sameSubscriptionPlan(
  plan: CurrentSubscriptionPlan,
  expected: SyntheticBaselineSnapshot["subscriptionPlan"],
) {
  return (
    plan.tier === expected.tier &&
    plan.name === expected.name &&
    plan.priceCents === expected.priceCents &&
    plan.stripePriceId === expected.stripePriceId
  );
}

async function checkHierarchySchema(client: PrismaClient): Promise<SchemaCheck> {
  const tableRows = await client.$queryRaw<Array<{ exists: boolean }>>`
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name = 'LocationAlias'
    ) AS exists
  `;
  const columnRows = await client.$queryRaw<
    Array<{ column_name: string }>
  >`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'Location'
      AND column_name IN ('localMunicipality', 'locationType', 'locationScope', 'canonicalName', 'canonicalSlug', 'parentId', 'isCanonical')
  `;

  const issues: string[] = [];
  if (!tableRows[0]?.exists) {
    issues.push(
      'Missing required hierarchy table "LocationAlias"; apply the location-hierarchy migration before preview refresh.',
    );
  }

  const requiredColumns = new Set([
    "localMunicipality",
    "locationType",
    "locationScope",
    "canonicalName",
    "canonicalSlug",
    "parentId",
    "isCanonical",
  ]);
  columnRows.forEach((row) => requiredColumns.delete(row.column_name));
  if (requiredColumns.size > 0) {
    issues.push(
      `Missing required Location columns: ${Array.from(requiredColumns).sort().join(", ")}.`,
    );
  }

  return {
    ok: issues.length === 0,
    issues,
  };
}

async function loadPreviewRefreshState(
  client: PrismaClient,
): Promise<PreviewRefreshState> {
  const [agents, locations, listings, developments, subscriptionPlans, auditLogCount, leadCount] =
    await Promise.all([
      client.agent.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          agencyName: true,
          avatarUrl: true,
          ppraVerifiedAt: true,
        },
        orderBy: { email: "asc" },
      }),
      client.location.findMany({
        select: {
          id: true,
          province: true,
          district: true,
          localMunicipality: true,
          town: true,
          area: true,
          subArea: true,
          locationType: true,
          locationScope: true,
          canonicalName: true,
          canonicalSlug: true,
          parentId: true,
          municipalityCode: true,
          districtCode: true,
          sourceLabel: true,
          deferredReason: true,
          legacySlugs: true,
          isCanonical: true,
          isSelectable: true,
          isBrowseLanding: true,
          aliases: {
            select: {
              name: true,
              slug: true,
              kind: true,
            },
            orderBy: [{ kind: "asc" }, { slug: "asc" }],
          },
        },
      }),
      client.listing.findMany({
        select: {
          id: true,
          title: true,
          description: true,
          price: true,
          saleType: true,
          category: true,
          propertyType: true,
          bedrooms: true,
          bathrooms: true,
          parking: true,
          erfSize: true,
          floorSize: true,
          addressText: true,
          lat: true,
          lng: true,
          images: true,
          featured: true,
          publishedAt: true,
          status: true,
          reviewNote: true,
          reviewedAt: true,
          reviewedBy: true,
          createdAt: true,
          updatedAt: true,
          agent: {
            select: {
              email: true,
            },
          },
          location: {
            select: {
              province: true,
              district: true,
              localMunicipality: true,
              town: true,
              area: true,
              subArea: true,
            },
          },
          listingImages: {
            select: {
              id: true,
              url: true,
              sortOrder: true,
            },
            orderBy: { sortOrder: "asc" },
          },
        },
      }),
      client.development.findMany({
        select: {
          id: true,
          name: true,
          town: true,
          area: true,
          description: true,
          priceFrom: true,
        },
      }),
      client.subscriptionPlan.findMany({
        select: {
          id: true,
          tier: true,
          name: true,
          priceCents: true,
          stripePriceId: true,
          _count: {
            select: {
              subscriptions: true,
            },
          },
        },
      }),
      client.auditLog.count(),
      client.lead.count(),
    ]);

  return {
    agents,
    locations,
    listings,
    developments,
    subscriptionPlans: subscriptionPlans.map((plan) => ({
      id: plan.id,
      tier: plan.tier,
      name: plan.name,
      priceCents: plan.priceCents,
      stripePriceId: plan.stripePriceId,
      subscriptionCount: plan._count.subscriptions,
    })),
    auditLogCount,
    leadCount,
  };
}

export function buildPreviewRefreshPlan(
  expected: SyntheticBaselineSnapshot,
  state: PreviewRefreshState,
  schema: SchemaCheck,
): PreviewRefreshPlan {
  const counts = makeCounts();
  const unknownRows = [...schema.issues];
  const expectedAgentByEmail = new Map(
    expected.agents.map((agent) => [agent.email, agent]),
  );
  const expectedLocationByKey = new Map(
    expected.locations.map((location) => [location.key, location]),
  );
  const expectedListingByStableKey = new Map(
    expected.listings.map((listing) => [listing.stableKey, listing]),
  );
  const expectedDevelopmentByName = new Map(
    expected.developments.map((development) => [development.name, development]),
  );

  const existingAgentIdByEmail = new Map<string, string>();
  for (const agent of state.agents) {
    if (expectedAgentByEmail.has(agent.email)) {
      if (existingAgentIdByEmail.has(agent.email)) {
        unknownRows.push(`Duplicate expected synthetic agent email: ${agent.email}`);
        continue;
      }

      existingAgentIdByEmail.set(agent.email, agent.id);
    } else if (hasSyntheticAgentMarker(agent.email)) {
      unknownRows.push(`Ambiguous synthetic-domain agent preserved by abort: ${agent.email}`);
    } else {
      counts.agents.preserve += 1;
    }
  }

  for (const agent of expected.agents) {
    const existingId = existingAgentIdByEmail.get(agent.email);
    if (!existingId) {
      counts.agents.create += 1;
      continue;
    }

    const current = state.agents.find((entry) => entry.id === existingId);
    if (!current) {
      counts.agents.create += 1;
      continue;
    }

    if (
      current.name === agent.name &&
      current.phone === agent.phone &&
      current.agencyName === agent.agencyName &&
      current.avatarUrl === agent.avatarUrl
    ) {
      counts.agents.preserve += 1;
    } else {
      counts.agents.update += 1;
    }
  }

  const existingLocationIdByKey = new Map<string, string>();
  for (const location of state.locations) {
    const key = getLocationKey(location);
    if (expectedLocationByKey.has(key)) {
      if (existingLocationIdByKey.has(key)) {
        unknownRows.push(`Duplicate expected synthetic location key: ${key}`);
        continue;
      }

      existingLocationIdByKey.set(key, location.id);
    } else if (location.sourceLabel === "Synthetic seed location") {
      unknownRows.push(`Ambiguous synthetic-marker location preserved by abort: ${key}`);
    } else {
      counts.locations.preserve += 1;
    }
  }

  const expectedLocationIdByKey = new Map(existingLocationIdByKey);
  for (const location of expected.locations) {
    const currentId = existingLocationIdByKey.get(location.key);
    const expectedParentId = location.parentKey
      ? expectedLocationIdByKey.get(location.parentKey) ?? null
      : null;
    if (!currentId) {
      counts.locations.create += 1;
      continue;
    }

    const current = state.locations.find((entry) => entry.id === currentId);
    if (!current) {
      counts.locations.create += 1;
      continue;
    }

    if (sameLocation(current, location, expectedParentId)) {
      counts.locations.preserve += 1;
    } else {
      counts.locations.update += 1;
    }
  }

  const existingListingIdByStableKey = new Map<string, string>();
  const ownedListingIdsToDelete: string[] = [];
  for (const listing of state.listings) {
    const expectedListing = expectedListingByStableKey.get(listing.addressText);
    if (expectedListing) {
      if (existingListingIdByStableKey.has(listing.addressText)) {
        unknownRows.push(`Duplicate expected synthetic listing address: ${listing.addressText}`);
        continue;
      }

      const ownershipCheck = checkListingOwnership(listing, expectedListing);
      if (!ownershipCheck.owned) {
        const reasonLabel =
          ownershipCheck.reason === "title-mismatch"
            ? "title"
            : ownershipCheck.reason === "agent-mismatch"
              ? "agent"
              : "location tuple";
        unknownRows.push(
          `Ambiguous synthetic listing fingerprint for ${listing.addressText}; ${reasonLabel} does not match the deterministic baseline.`,
        );
        continue;
      }

      existingListingIdByStableKey.set(listing.addressText, listing.id);
      continue;
    }

    if (hasSyntheticListingMarker(listing)) {
      unknownRows.push(`Ambiguous synthetic-marker listing preserved by abort: ${listing.addressText}`);
    } else {
      counts.listings.preserve += 1;
      counts.listingImages.preserve += listing.listingImages.length;
    }
  }

  for (const listing of expected.listings) {
    const currentId = existingListingIdByStableKey.get(listing.stableKey);
    if (!currentId) {
      counts.listings.create += 1;
      counts.listingImages.create += listing.images.length;
      continue;
    }

    const current = state.listings.find((entry) => entry.id === currentId);
    if (!current) {
      counts.listings.create += 1;
      counts.listingImages.create += listing.images.length;
      continue;
    }

    if (sameListing(current, listing)) {
      counts.listings.preserve += 1;
      counts.listingImages.preserve += listing.images.length;
    } else {
      counts.listings.update += 1;
      counts.listingImages.delete += current.listingImages.length;
      counts.listingImages.create += listing.images.length;
    }
  }

  for (const development of state.developments) {
    if (expectedDevelopmentByName.has(development.name)) {
      continue;
    }

    if (hasSyntheticDevelopmentMarker(development)) {
      unknownRows.push(
        `Ambiguous synthetic-marker development preserved by abort: ${development.name}`,
      );
    } else {
      counts.developments.preserve += 1;
    }
  }

  const existingDevelopmentIdByName = new Map<string, string>();
  for (const development of expected.developments) {
    const current = state.developments.find((entry) => entry.name === development.name);
    if (!current) {
      counts.developments.create += 1;
      continue;
    }

    existingDevelopmentIdByName.set(development.name, current.id);
    if (sameDevelopment(current, development)) {
      counts.developments.preserve += 1;
    } else {
      counts.developments.update += 1;
    }
  }

  const existingBasicPlan = state.subscriptionPlans.find(
    (plan) => plan.tier === basicPlanTier,
  );
  if (!existingBasicPlan) {
    counts.subscriptionPlans.create += 1;
  } else if (sameSubscriptionPlan(existingBasicPlan, expected.subscriptionPlan)) {
    counts.subscriptionPlans.preserve += 1;
  } else if (existingBasicPlan.subscriptionCount > 0) {
    unknownRows.push(
      "The BASIC subscription plan differs from the deterministic baseline and is already referenced by preserved subscriptions.",
    );
  } else {
    counts.subscriptionPlans.update += 1;
  }

  return {
    ok: schema.ok && unknownRows.length === 0,
    schema,
    unknownRows,
    counts,
    expected,
    state,
    ownedListingIdsToDelete,
    existingAgentIdByEmail,
    existingLocationIdByKey,
    existingListingIdByStableKey,
    existingDevelopmentIdByName,
  };
}

async function applyPreviewRefreshPlan(plan: PreviewRefreshPlan): Promise<void> {
  const expectedLocationIdByKey = new Map(plan.existingLocationIdByKey);
  const expectedAgentIdByEmail = new Map(plan.existingAgentIdByEmail);
  const transactionConfig = getPreviewRefreshTransactionConfig();

  await prisma.$transaction(
    async (tx) => {
      for (const agent of plan.expected.agents) {
        const upserted = await tx.agent.upsert({
          where: { email: agent.email },
          update: {
            name: agent.name,
            phone: agent.phone,
            agencyName: agent.agencyName,
            avatarUrl: agent.avatarUrl,
          },
          create: {
            name: agent.name,
            phone: agent.phone,
            email: agent.email,
            agencyName: agent.agencyName,
            avatarUrl: agent.avatarUrl,
            ppraVerifiedAt: new Date(),
          },
          select: { id: true },
        });
        expectedAgentIdByEmail.set(agent.email, upserted.id);
      }

      for (const location of plan.expected.locations) {
        const parentId = location.parentKey
          ? expectedLocationIdByKey.get(location.parentKey) ?? null
          : null;
        const data = {
          province: location.province,
          district: location.district,
          localMunicipality: location.localMunicipality,
          town: location.town,
          area: location.area,
          subArea: location.subArea,
          locationType: location.metadata.locationType,
          locationScope: location.metadata.locationScope,
          canonicalName: location.metadata.canonicalName,
          canonicalSlug: location.metadata.canonicalSlug,
          parentId,
          municipalityCode: location.metadata.municipalityCode,
          districtCode: location.metadata.districtCode,
          sourceLabel: location.metadata.sourceLabel,
          deferredReason: location.metadata.deferredReason,
          legacySlugs: location.metadata.legacySlugs,
          isCanonical: location.metadata.isCanonical,
          isSelectable: location.metadata.isSelectable,
          isBrowseLanding: location.metadata.isBrowseLanding,
        };

        const existingId = expectedLocationIdByKey.get(location.key);
        const saved = existingId
          ? await tx.location.update({
              where: { id: existingId },
              data,
              select: { id: true },
            })
          : await tx.location.create({
              data,
              select: { id: true },
            });
        expectedLocationIdByKey.set(location.key, saved.id);

        await tx.locationAlias.deleteMany({
          where: {
            locationId: saved.id,
          },
        });
        if (location.metadata.aliases.length > 0) {
          await tx.locationAlias.createMany({
            data: location.metadata.aliases.map((alias) => ({
              locationId: saved.id,
              name: alias.name,
              slug: alias.name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/(^-|-$)/g, ""),
              kind: alias.kind,
            })),
          });
        }
      }

      for (const listing of plan.expected.listings) {
        const locationId = expectedLocationIdByKey.get(listing.locationKey);
        const agentId = expectedAgentIdByEmail.get(listing.agentEmail);
        if (!locationId || !agentId) {
          throw new Error(
            `Preview refresh lost a required synthetic reference for ${listing.addressText}.`,
          );
        }

        const payload = {
          title: listing.title,
          description: listing.description,
          price: listing.price,
          saleType: listing.saleType,
          category: listing.category,
          propertyType: listing.propertyType,
          bedrooms: listing.bedrooms,
          bathrooms: listing.bathrooms,
          parking: listing.parking,
          erfSize: listing.erfSize,
          floorSize: listing.floorSize,
          addressText: listing.addressText,
          lat: listing.lat,
          lng: listing.lng,
          images: listing.images,
          featured: listing.featured,
          publishedAt: listing.publishedAt,
          status: listing.status,
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          locationId,
          agentId,
        };
        const existingId = plan.existingListingIdByStableKey.get(listing.stableKey);
        const saved = existingId
          ? await tx.listing.update({
              where: { id: existingId },
              data: {
                ...payload,
                listingImages: {
                  deleteMany: {},
                  create: listing.images.map((url, imageIndex) => ({
                    url,
                    sortOrder: imageIndex,
                  })),
                },
              },
              select: { id: true },
            })
          : await tx.listing.create({
              data: {
                ...payload,
                listingImages: {
                  create: listing.images.map((url, imageIndex) => ({
                    url,
                    sortOrder: imageIndex,
                  })),
                },
              },
              select: { id: true },
            });

        void saved;
      }

      for (const development of plan.expected.developments) {
        const existingId = plan.existingDevelopmentIdByName.get(development.name);
        if (existingId) {
          await tx.development.update({
            where: { id: existingId },
            data: development,
          });
        } else {
          await tx.development.create({
            data: development,
          });
        }
      }

      const existingBasicPlan = plan.state.subscriptionPlans.find(
        (entry) => entry.tier === basicPlanTier,
      );
      if (!existingBasicPlan) {
        await tx.subscriptionPlan.create({
          data: plan.expected.subscriptionPlan,
        });
      } else if (existingBasicPlan.subscriptionCount === 0) {
        await tx.subscriptionPlan.update({
          where: { id: existingBasicPlan.id },
          data: plan.expected.subscriptionPlan,
        });
      }
    },
    {
      maxWait: transactionConfig.maxWaitMs,
      timeout: transactionConfig.timeoutMs,
    },
  );
}

function summariseImagePrefixes(listings: CurrentListing[]) {
  const counts = new Map<string, number>();
  for (const listing of listings) {
    for (const image of listing.listingImages) {
      const prefix = image.url.startsWith("/images/listings/vhembe/")
        ? "/images/listings/vhembe/"
        : image.url.startsWith(legacySeedPrefix)
          ? legacySeedPrefix
          : "other";
      counts.set(prefix, (counts.get(prefix) ?? 0) + 1);
    }
  }

  return Object.fromEntries(Array.from(counts.entries()).sort());
}

export async function inspectPreviewRefresh() {
  assertPreviewRefreshEnvironmentAllowed();
  const schema = await checkHierarchySchema(prisma);
  const expected = buildSyntheticBaselineSnapshot();
  const state = await loadPreviewRefreshState(prisma);
  const plan = buildPreviewRefreshPlan(expected, state, schema);
  const syntheticListingCount = expected.listings.filter((listing) =>
    plan.existingListingIdByStableKey.has(listing.stableKey),
  ).length;
  const syntheticAgentCount = expected.agents.filter((agent) =>
    plan.existingAgentIdByEmail.has(agent.email),
  ).length;
  const orphanedListingImages = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS count
    FROM "ListingImage" li
    LEFT JOIN "Listing" l ON l."id" = li."listingId"
    WHERE l."id" IS NULL
  `;
  const orphanedListingLocations = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS count
    FROM "Listing" l
    LEFT JOIN "Location" loc ON loc."id" = l."locationId"
    WHERE loc."id" IS NULL
  `;

  return {
    safeForPreviewRefresh: plan.ok,
    schemaIssues: schema.issues,
    unknownRows: plan.unknownRows,
    syntheticListingCount,
    preservedListingCount: state.listings.length - syntheticListingCount,
    syntheticAgentCount,
    preservedAgentCount: state.agents.length - syntheticAgentCount,
    canonicalLocationCount: state.locations.filter((location) => location.isCanonical)
      .length,
    listingImageCount: state.listings.reduce(
      (total, listing) => total + listing.listingImages.length,
      0,
    ),
    listingImagePathPrefixes: summariseImagePrefixes(state.listings),
    listingsWithoutImages: state.listings
      .filter((listing) => listing.listingImages.length === 0)
      .map((listing) => listing.addressText),
    orphanedListingImageCount: Number(orphanedListingImages[0]?.count ?? 0),
    orphanedListingLocationCount: Number(orphanedListingLocations[0]?.count ?? 0),
    auditLogCount: state.auditLogCount,
    leadCount: state.leadCount,
    plannedCounts: plan.counts,
  };
}

export async function runPreviewRefresh(options: { apply: boolean }) {
  assertPreviewRefreshEnvironmentAllowed();
  const transactionConfig = getPreviewRefreshTransactionConfig();
  const schema = await checkHierarchySchema(prisma);
  const expected = buildSyntheticBaselineSnapshot();
  const state = await loadPreviewRefreshState(prisma);
  const plan = buildPreviewRefreshPlan(expected, state, schema);

  if (options.apply) {
    assertPreviewRefreshApplyAllowed();
    if (!plan.ok) {
      throw new Error(
        `Preview refresh aborted because the database could not be classified safely.\n${plan.unknownRows.join("\n")}`,
      );
    }
    await applyPreviewRefreshPlan(plan);
  }

  const inspection = await inspectPreviewRefresh();
  return {
    mode: options.apply ? "apply" : "dry-run",
    applied: options.apply && plan.ok,
    transactionConfig,
    safeForPreviewRefresh: plan.ok,
    schemaIssues: plan.schema.issues,
    unknownRows: plan.unknownRows,
    plannedCounts: plan.counts,
    inspection,
  };
}

export async function closePreviewRefreshClient() {
  await prisma.$disconnect();
}
