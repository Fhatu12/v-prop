import { readFileSync } from "node:fs";
import path from "node:path";
import { buildPreviewRefreshPlan } from "../prisma/preview-refresh";
import {
  assertDestructiveSeedAllowed,
  assertPreviewRefreshApplyAllowed,
  assertPreviewRefreshEnvironmentAllowed,
} from "../prisma/seed-safety";
import { buildSyntheticBaselineSnapshot } from "../prisma/synthetic-baseline";

const legacySeedPrefix = "/images" + "/" + "seed/";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function expectThrows(fn: () => void, pattern: RegExp, message: string) {
  try {
    fn();
  } catch (error) {
    assert(
      pattern.test(String(error)),
      `${message}: unexpected error ${String(error)}`,
    );
    return;
  }

  throw new Error(`${message}: expected function to throw`);
}

function makeStateFromSnapshot() {
  const snapshot = buildSyntheticBaselineSnapshot(new Date("2026-07-07T10:00:00.000Z"));
  const agents = snapshot.agents.map((agent, index) => ({
    id: `agent-${index + 1}`,
    email: agent.email,
    name: agent.name,
    phone: agent.phone,
    agencyName: agent.agencyName,
    avatarUrl: agent.avatarUrl,
    ppraVerifiedAt: new Date("2026-07-01T10:00:00.000Z"),
  }));
  const locations = snapshot.locations.map((location, index) => ({
    id: `location-${index + 1}`,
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
    parentId: null as string | null,
    municipalityCode: location.metadata.municipalityCode,
    districtCode: location.metadata.districtCode,
    sourceLabel: location.metadata.sourceLabel,
    deferredReason: location.metadata.deferredReason,
    legacySlugs: location.metadata.legacySlugs,
    isCanonical: location.metadata.isCanonical,
    isSelectable: location.metadata.isSelectable,
    isBrowseLanding: location.metadata.isBrowseLanding,
    aliases: location.metadata.aliases.map((alias) => ({
      name: alias.name,
      slug: alias.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, ""),
      kind: alias.kind,
    })),
  }));
  const locationIdByKey = new Map(snapshot.locations.map((location, index) => [location.key, `location-${index + 1}`]));
  locations.forEach((location, index) => {
    const snapshotLocation = snapshot.locations[index];
    location.parentId = snapshotLocation.parentKey
      ? locationIdByKey.get(snapshotLocation.parentKey) ?? null
      : null;
  });
  const listings = snapshot.listings.map((listing, index) => ({
    id: `listing-${index + 1}`,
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
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt,
    agent: {
      email: listing.agentEmail,
    },
    location: snapshot.locations.find((location) => location.key === listing.locationKey)!,
    listingImages: listing.images.map((url, imageIndex) => ({
      id: `image-${index + 1}-${imageIndex + 1}`,
      url,
      sortOrder: imageIndex,
    })),
  }));

  return {
    snapshot,
    state: {
      agents: [
        ...agents,
        {
          id: "agent-manual",
          email: "preview.agent@example.com",
          name: "Preview Agent",
          phone: "+27 11 000 0000",
          agencyName: "Preview Realty",
          avatarUrl: null,
          ppraVerifiedAt: null,
        },
      ],
      locations: [
        ...locations,
        {
          id: "location-manual",
          province: "",
          district: "",
          localMunicipality: "",
          town: "",
          area: "",
          subArea: null,
          locationType: "LOCALITY",
          locationScope: "PRODUCT_DEFINED",
          canonicalName: null,
          canonicalSlug: null,
          parentId: null,
          municipalityCode: null,
          districtCode: null,
          sourceLabel: null,
          deferredReason: null,
          legacySlugs: [],
          isCanonical: false,
          isSelectable: false,
          isBrowseLanding: false,
          aliases: [],
        },
      ],
      listings: [
        ...listings,
        {
          id: "listing-manual",
          title: "Manual draft listing",
          description: "",
          price: 1,
          saleType: "FOR_SALE",
          category: "RESIDENTIAL",
          propertyType: "House",
          bedrooms: null,
          bathrooms: null,
          parking: null,
          erfSize: null,
          floorSize: null,
          addressText: "",
          lat: null,
          lng: null,
          images: [] as string[],
          featured: false,
          publishedAt: null,
          status: "DRAFT",
          reviewNote: null,
          reviewedAt: null,
          reviewedBy: null,
          createdAt: new Date("2026-07-06T10:00:00.000Z"),
          updatedAt: new Date("2026-07-06T10:00:00.000Z"),
          agent: { email: "preview.agent@example.com" },
          location: {
            province: "",
            district: "",
            localMunicipality: "",
            town: "",
            area: "",
            subArea: null,
          },
          listingImages: [],
        },
      ],
      developments: [
        ...snapshot.developments.map((development, index) => ({
          id: `development-${index + 1}`,
          ...development,
        })),
      ],
      subscriptionPlans: [
        {
          id: "plan-basic",
          tier: snapshot.subscriptionPlan.tier,
          name: snapshot.subscriptionPlan.name,
          priceCents: snapshot.subscriptionPlan.priceCents,
          stripePriceId: snapshot.subscriptionPlan.stripePriceId,
          subscriptionCount: 0,
        },
      ],
      auditLogCount: 1,
      leadCount: 0,
    },
  };
}

function main() {
  expectThrows(
    () =>
      assertDestructiveSeedAllowed({
        DATABASE_URL: "postgresql://user:pass@db.prisma.io:5432/app",
      }),
    /non-local database host/,
    "destructive seed must reject non-local databases by default",
  );
  expectThrows(
    () =>
      assertDestructiveSeedAllowed({
        DATABASE_URL: "postgresql://user:pass@127.0.0.1:5432/app",
        VERCEL_ENV: "production",
      }),
    /production-classified/,
    "destructive seed must reject production-classified environments",
  );
  expectThrows(
    () => assertPreviewRefreshEnvironmentAllowed({ VERCEL_ENV: "production" }),
    /production-classified/,
    "preview refresh must reject production-classified environments",
  );
  expectThrows(
    () =>
      assertPreviewRefreshApplyAllowed({
        DATABASE_URL: "postgresql://user:pass@db.prisma.io:5432/app",
      }),
    /PRISMA_PREVIEW_REFRESH_CONFIRM/,
    "preview refresh apply must require explicit confirmation",
  );

  const { snapshot, state } = makeStateFromSnapshot();
  const pristinePlan = buildPreviewRefreshPlan(snapshot, state, {
    ok: true,
    issues: [],
  });
  assert(pristinePlan.ok, "expected exact synthetic baseline state to be safe");
  assert(pristinePlan.counts.agents.create === 0, "no synthetic agents should be created");
  assert(pristinePlan.counts.locations.create === 0, "no synthetic locations should be created");
  assert(pristinePlan.counts.listings.create === 0, "no synthetic listings should be created");
  assert(pristinePlan.counts.listings.update === 0, "no synthetic listings should be updated");
  assert(pristinePlan.counts.listings.preserve >= 51, "manual and synthetic listings should be preserved");

  const legacyImagePlanState = makeStateFromSnapshot().state;
  legacyImagePlanState.listings[0] = {
    ...legacyImagePlanState.listings[0],
    images: [
      `${legacySeedPrefix}legacy-1.svg`,
      `${legacySeedPrefix}legacy-2.svg`,
      `${legacySeedPrefix}legacy-3.svg`,
    ],
    listingImages: [
      { id: "legacy-1", url: `${legacySeedPrefix}legacy-1.svg`, sortOrder: 0 },
      { id: "legacy-2", url: `${legacySeedPrefix}legacy-2.svg`, sortOrder: 1 },
      { id: "legacy-3", url: `${legacySeedPrefix}legacy-3.svg`, sortOrder: 2 },
    ],
  } as (typeof legacyImagePlanState.listings)[number];
  const legacyImagePlan = buildPreviewRefreshPlan(snapshot, legacyImagePlanState, {
    ok: true,
    issues: [],
  });
  assert(legacyImagePlan.ok, "legacy image rows on synthetic listings should still be refreshable");
  assert(legacyImagePlan.counts.listings.update === 1, "legacy synthetic listing should be updated");
  assert(legacyImagePlan.counts.listingImages.delete === 3, "legacy synthetic listing images should be replaced");
  assert(legacyImagePlan.counts.listingImages.create >= 3, "replacement listing images should be planned");

  const missingSchemaPlan = buildPreviewRefreshPlan(snapshot, state, {
    ok: false,
    issues: ['Missing required hierarchy table "LocationAlias".'],
  });
  assert(!missingSchemaPlan.ok, "missing hierarchy schema must abort refresh safety");

  const ambiguousListingState = makeStateFromSnapshot().state;
  ambiguousListingState.listings.push({
    ...ambiguousListingState.listings[0],
    id: "listing-ambiguous",
    addressText: "999 Synthetic Way",
    title: "Synthetic Demo: unexpected listing",
  });
  const ambiguousListingPlan = buildPreviewRefreshPlan(snapshot, ambiguousListingState, {
    ok: true,
    issues: [],
  });
  assert(!ambiguousListingPlan.ok, "unknown synthetic-marker listings must abort");

  const previewRefreshSource = readFileSync(
    path.join(process.cwd(), "prisma", "preview-refresh.ts"),
    "utf8",
  );
  assert(
    !/\.deleteMany\(\)/.test(previewRefreshSource),
    "preview refresh path must not use broad unscoped deleteMany() calls",
  );
}

main();
