import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import {
  buildPreviewRefreshPlan,
  closePreviewRefreshClient,
  getPreviewRefreshTransactionConfig,
  runPreviewRefresh,
} from "../prisma/preview-refresh";
import {
  assertDestructiveSeedAllowed,
  assertPreviewRefreshApplyAllowed,
  assertPreviewRefreshEnvironmentAllowed,
  getDatabaseTargetInfo,
} from "../prisma/seed-safety";
import { buildSyntheticBaselineSnapshot } from "../prisma/synthetic-baseline";

const loadEnvFile = (
  process as NodeJS.Process & { loadEnvFile?: (path?: string) => void }
).loadEnvFile;

if (!process.env.DATABASE_URL && existsSync(".env.local")) {
  loadEnvFile?.(".env.local");
}

const prisma = new PrismaClient();
const legacySeedPrefix = "/images" + "/" + "seed/";

type PreviewRefreshState = Parameters<typeof buildPreviewRefreshPlan>[1];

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

async function expectRejects(
  fn: () => Promise<unknown>,
  pattern: RegExp,
  message: string,
) {
  try {
    await fn();
  } catch (error) {
    assert(
      pattern.test(String(error)),
      `${message}: unexpected error ${String(error)}`,
    );
    return;
  }

  throw new Error(`${message}: expected promise to reject`);
}

function assertLocalMutationTarget() {
  const target = getDatabaseTargetInfo(process.env.DATABASE_URL);
  assert(target.isLocalHost, "preview-refresh tests require a local database host");
}

function runCommand(
  command: string,
  args: string[],
  env: NodeJS.ProcessEnv = process.env,
) {
  execFileSync(command, args, {
    cwd: process.cwd(),
    env,
    stdio: "pipe",
    encoding: "utf8",
  });
}

function withEnvironmentOverrides<T>(
  overrides: Record<string, string | undefined>,
  callback: () => T,
) {
  const originalValues = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(overrides)) {
    originalValues.set(key, process.env[key]);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  try {
    return callback();
  } finally {
    for (const [key, value] of originalValues.entries()) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function withEnvironmentOverridesAsync<T>(
  overrides: Record<string, string | undefined>,
  callback: () => Promise<T>,
) {
  const originalValues = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(overrides)) {
    originalValues.set(key, process.env[key]);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  try {
    return await callback();
  } finally {
    for (const [key, value] of originalValues.entries()) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

type TransactionMethod = (...args: unknown[]) => Promise<unknown>;

function installTransactionSpy() {
  const prototypeWithTransaction = PrismaClient.prototype as unknown as {
    $transaction: TransactionMethod;
  };
  const originalTransaction = prototypeWithTransaction.$transaction;
  const calls: Array<{ options: { maxWait?: number; timeout?: number } | undefined }> =
    [];

  prototypeWithTransaction.$transaction = async function (...args: unknown[]) {
    const maybeOptions =
      args[1] && typeof args[1] === "object"
        ? (args[1] as Record<string, unknown>)
        : undefined;
    if (typeof args[0] === "function") {
      calls.push({
        options: maybeOptions
          ? {
              maxWait:
                typeof maybeOptions.maxWait === "number"
                  ? maybeOptions.maxWait
                  : undefined,
              timeout:
                typeof maybeOptions.timeout === "number"
                  ? maybeOptions.timeout
                  : undefined,
            }
          : undefined,
      });
    }

    return originalTransaction.apply(this, args);
  };

  return {
    calls,
    restore() {
      prototypeWithTransaction.$transaction = originalTransaction;
    },
  };
}

async function loadPreviewRefreshState(): Promise<PreviewRefreshState> {
  const [
    agents,
    locations,
    listings,
    developments,
    subscriptionPlans,
    auditLogCount,
    leadCount,
  ] = await Promise.all([
    prisma.agent.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        agencyName: true,
        avatarUrl: true,
        ppraVerifiedAt: true,
      },
      orderBy: {
        email: "asc",
      },
    }),
    prisma.location.findMany({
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
    prisma.listing.findMany({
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
          orderBy: {
            sortOrder: "asc",
          },
        },
      },
    }),
    prisma.development.findMany({
      select: {
        id: true,
        name: true,
        town: true,
        area: true,
        description: true,
        priceFrom: true,
      },
    }),
    prisma.subscriptionPlan
      .findMany({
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
      })
      .then((rows) =>
        rows.map((plan) => ({
          id: plan.id,
          tier: plan.tier,
          name: plan.name,
          priceCents: plan.priceCents,
          stripePriceId: plan.stripePriceId,
          subscriptionCount: plan._count.subscriptions,
        })),
      ),
    prisma.auditLog.count(),
    prisma.lead.count(),
  ]);

  return {
    agents,
    locations,
    listings,
    developments,
    subscriptionPlans,
    auditLogCount,
    leadCount,
  };
}

function makeStateFromSnapshot() {
  const snapshot = buildSyntheticBaselineSnapshot(
    new Date("2026-07-07T10:00:00.000Z"),
  );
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
  const locationIdByKey = new Map(
    snapshot.locations.map((location, index) => [
      location.key,
      `location-${index + 1}`,
    ]),
  );
  locations.forEach((location, index) => {
    const snapshotLocation = snapshot.locations[index];
    location.parentId = snapshotLocation.parentKey
      ? (locationIdByKey.get(snapshotLocation.parentKey) ?? null)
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
    location:
      snapshot.locations.find((location) => location.key === listing.locationKey)!,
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

async function createManualFixture() {
  assertLocalMutationTarget();

  const agent = await prisma.agent.create({
    data: {
      name: "QA Preserve Agent",
      phone: "+27 82 000 9999",
      email: "qa-preview-agent@example.com",
      agencyName: "QA Preserve Realty",
      avatarUrl: null,
    },
    select: {
      id: true,
      email: true,
    },
  });
  const location = await prisma.location.create({
    data: {
      province: "Limpopo",
      district: "Vhembe",
      localMunicipality: "Musina",
      town: "QA Junction",
      area: "Manual Preserve Area",
      subArea: null,
      locationType: "LOCALITY",
      locationScope: "PRODUCT_DEFINED",
      canonicalName: "QA Junction",
      canonicalSlug: "qa-junction",
      sourceLabel: "QA manual fixture",
      isCanonical: false,
      isSelectable: false,
      isBrowseLanding: false,
    },
    select: {
      id: true,
    },
  });
  const agentUser = await prisma.agentUser.create({
    data: {
      email: "qa-preview-user@example.com",
      passwordHash: "qa-manual-password-hash",
      agentId: agent.id,
      lastLoginAt: new Date("2026-07-07T08:00:00.000Z"),
    },
    select: {
      id: true,
    },
  });
  const session = await prisma.agentSession.create({
    data: {
      token: "qa-manual-session-token",
      userId: agentUser.id,
      expiresAt: new Date("2026-08-01T00:00:00.000Z"),
    },
    select: {
      id: true,
    },
  });
  const listing = await prisma.listing.create({
    data: {
      title: "Manual QA draft listing",
      description:
        "Manual fixture listing that must survive preview refresh unchanged.",
      price: 1234567,
      saleType: "FOR_SALE",
      category: "RESIDENTIAL",
      propertyType: "House",
      bedrooms: 4,
      bathrooms: 2,
      parking: 2,
      erfSize: 600,
      floorSize: 240,
      addressText: "77 Manual Preserve Road, QA Junction",
      images: ["/manual/fixture-image.jpg"],
      featured: false,
      publishedAt: null,
      status: "DRAFT",
      locationId: location.id,
      agentId: agent.id,
      listingImages: {
        create: [{ url: "/manual/fixture-image.jpg", sortOrder: 0 }],
      },
    },
    select: {
      id: true,
    },
  });
  const lead = await prisma.lead.create({
    data: {
      listingId: listing.id,
      name: "QA Lead",
      phone: "+27 83 000 1111",
      email: "qa.lead@example.com",
      message: "Preserve this lead during preview refresh.",
    },
    select: {
      id: true,
    },
  });
  const auditLog = await prisma.auditLog.create({
    data: {
      actorType: "AGENT",
      actorId: agent.id,
      actorEmail: agent.email,
      action: "LISTING_CREATE",
      entityType: "LISTING",
      entityId: listing.id,
      summary: "QA manual fixture listing creation",
      metadata: { fixture: true, scope: "qa-preview-refresh" },
      ip: "127.0.0.1",
    },
    select: {
      id: true,
    },
  });
  const basicPlan = await prisma.subscriptionPlan.findUniqueOrThrow({
    where: {
      tier: "BASIC",
    },
    select: {
      id: true,
    },
  });
  const subscription = await prisma.subscription.create({
    data: {
      agentId: agent.id,
      planId: basicPlan.id,
      stripeCustomerId: "qa_cus_manual_preview",
      stripeSubscriptionId: "qa_sub_manual_preview",
      status: "ACTIVE",
      currentPeriodStart: new Date("2026-07-01T00:00:00.000Z"),
      currentPeriodEnd: new Date("2026-08-01T00:00:00.000Z"),
    },
    select: {
      id: true,
    },
  });
  const paymentEvent = await prisma.paymentEvent.create({
    data: {
      stripeEventId: "qa_evt_manual_preview",
      eventType: "invoice.payment_succeeded",
      payload: { fixture: true },
      processed: true,
      subscriptionId: subscription.id,
    },
    select: {
      id: true,
    },
  });

  return {
    agentId: agent.id,
    locationId: location.id,
    listingId: listing.id,
    agentUserId: agentUser.id,
    sessionId: session.id,
    leadId: lead.id,
    auditLogId: auditLog.id,
    subscriptionId: subscription.id,
    paymentEventId: paymentEvent.id,
  };
}

async function queryManualFixtureSnapshot() {
  const agent = await prisma.agent.findUniqueOrThrow({
    where: {
      email: "qa-preview-agent@example.com",
    },
    select: {
      id: true,
      name: true,
      email: true,
      agencyName: true,
    },
  });
  const location = await prisma.location.findFirstOrThrow({
    where: {
      town: "QA Junction",
      area: "Manual Preserve Area",
    },
    select: {
      id: true,
      town: true,
      area: true,
      sourceLabel: true,
    },
  });
  const listing = await prisma.listing.findFirstOrThrow({
    where: {
      title: "Manual QA draft listing",
    },
    select: {
      id: true,
      title: true,
      addressText: true,
      status: true,
      price: true,
      locationId: true,
      agentId: true,
      listingImages: {
        select: {
          url: true,
          sortOrder: true,
        },
        orderBy: {
          sortOrder: "asc",
        },
      },
    },
  });
  const agentUser = await prisma.agentUser.findUniqueOrThrow({
    where: {
      email: "qa-preview-user@example.com",
    },
    select: {
      id: true,
      agentId: true,
      email: true,
    },
  });
  const session = await prisma.agentSession.findUniqueOrThrow({
    where: {
      token: "qa-manual-session-token",
    },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
    },
  });
  const subscription = await prisma.subscription.findUniqueOrThrow({
    where: {
      agentId: agent.id,
    },
    select: {
      id: true,
      status: true,
      plan: {
        select: {
          tier: true,
          name: true,
          priceCents: true,
          stripePriceId: true,
        },
      },
    },
  });
  const payment = await prisma.paymentEvent.findUniqueOrThrow({
    where: {
      stripeEventId: "qa_evt_manual_preview",
    },
    select: {
      id: true,
      eventType: true,
      processed: true,
      subscriptionId: true,
    },
  });
  const lead = await prisma.lead.findFirstOrThrow({
    where: {
      email: "qa.lead@example.com",
    },
    select: {
      id: true,
      listingId: true,
      message: true,
    },
  });
  const audit = await prisma.auditLog.findFirstOrThrow({
    where: {
      summary: "QA manual fixture listing creation",
    },
    select: {
      id: true,
      action: true,
      entityId: true,
      actorType: true,
    },
  });

  return {
    agent,
    location,
    listing,
    agentUser,
    session,
    subscription,
    payment,
    lead,
    audit,
  };
}

function assertNoBroadDestructiveOperations() {
  const previewRefreshSource = readFileSync(
    path.join(process.cwd(), "prisma", "preview-refresh.ts"),
    "utf8",
  );
  const forbiddenPatterns = [
    /\.deleteMany\(\s*\)/,
    /\.deleteMany\(\s*\{\s*\}\s*\)/,
    /\.deleteMany\(\s*\{\s*where\s*:\s*\{\s*\}\s*\}\s*\)/,
    /\$executeRaw(?:Unsafe)?[\s\S]{0,200}\bTRUNCATE\b/i,
    /\$queryRaw(?:Unsafe)?[\s\S]{0,200}\bTRUNCATE\b/i,
    /\$executeRaw(?:Unsafe)?[\s\S]{0,200}\bDELETE\s+FROM\b(?![\s\S]{0,200}\bWHERE\b)/i,
    /\$queryRaw(?:Unsafe)?[\s\S]{0,200}\bDELETE\s+FROM\b(?![\s\S]{0,200}\bWHERE\b)/i,
  ];

  forbiddenPatterns.forEach((pattern) => {
    assert(
      !pattern.test(previewRefreshSource),
      `preview refresh path must not contain an unscoped destructive operation matching ${pattern}`,
    );
  });
}

async function runUnitPlanningChecks() {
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
  const defaultTransactionConfig = withEnvironmentOverrides(
    {
      PRISMA_PREVIEW_REFRESH_TRANSACTION_TIMEOUT_MS: undefined,
    },
    () => getPreviewRefreshTransactionConfig(),
  );
  assert(
    defaultTransactionConfig.timeoutMs === 180_000,
    "preview refresh must use the documented default transaction timeout",
  );
  assert(
    defaultTransactionConfig.maxWaitMs === 30_000,
    "preview refresh must use the documented default transaction maxWait",
  );
  assert(
    defaultTransactionConfig.timeoutSource === "default" &&
      defaultTransactionConfig.maxWaitSource === "default",
    "preview refresh must report default config sources when no override is set",
  );

  const overriddenTransactionConfig = withEnvironmentOverrides(
    {
      PRISMA_PREVIEW_REFRESH_TRANSACTION_TIMEOUT_MS: "45000",
    },
    () => getPreviewRefreshTransactionConfig(),
  );
  assert(
    overriddenTransactionConfig.timeoutMs === 45_000,
    "preview refresh must accept a valid integer timeout override",
  );
  assert(
    overriddenTransactionConfig.timeoutSource === "env",
    "preview refresh must report env as the timeout source when overridden",
  );
  assert(
    overriddenTransactionConfig.maxWaitMs === 30_000 &&
      overriddenTransactionConfig.maxWaitSource === "default",
    "preview refresh maxWait must remain bounded to the default value",
  );

  for (const invalidTimeoutOverride of [
    "",
    "0",
    "-1",
    "14_999",
    "14999",
    "300001",
    "12.5",
    "abc",
    " 45000 ",
  ]) {
    expectThrows(
      () =>
        withEnvironmentOverrides(
          {
            PRISMA_PREVIEW_REFRESH_TRANSACTION_TIMEOUT_MS:
              invalidTimeoutOverride,
          },
          () => getPreviewRefreshTransactionConfig(),
        ),
      /PRISMA_PREVIEW_REFRESH_TRANSACTION_TIMEOUT_MS/,
      `preview refresh must reject invalid timeout override ${JSON.stringify(invalidTimeoutOverride)}`,
    );
  }

  const { snapshot, state } = makeStateFromSnapshot();
  const pristinePlan = buildPreviewRefreshPlan(snapshot, state, {
    ok: true,
    issues: [],
  });
  assert(pristinePlan.ok, "expected exact synthetic baseline state to be safe");
  assert(
    pristinePlan.counts.agents.create === 0,
    "no synthetic agents should be created",
  );
  assert(
    pristinePlan.counts.locations.create === 0,
    "no synthetic locations should be created",
  );
  assert(
    pristinePlan.counts.listings.create === 0,
    "no synthetic listings should be created",
  );
  assert(
    pristinePlan.counts.listings.update === 0,
    "no synthetic listings should be updated",
  );
  assert(
    pristinePlan.counts.listings.preserve >= 51,
    "manual and synthetic listings should be preserved",
  );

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
  assert(
    legacyImagePlan.ok,
    "legacy image rows on synthetic listings should still be refreshable",
  );
  assert(
    legacyImagePlan.counts.listings.update === 1,
    "legacy synthetic listing should be updated",
  );
  assert(
    legacyImagePlan.counts.listingImages.delete === 3,
    "legacy synthetic listing images should be replaced",
  );
  assert(
    legacyImagePlan.counts.listingImages.create >= 3,
    "replacement listing images should be planned",
  );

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
  const ambiguousListingPlan = buildPreviewRefreshPlan(
    snapshot,
    ambiguousListingState,
    {
      ok: true,
      issues: [],
    },
  );
  assert(!ambiguousListingPlan.ok, "unknown synthetic-marker listings must abort");

  const mismatchedAgentState = makeStateFromSnapshot().state;
  mismatchedAgentState.listings[0] = {
    ...mismatchedAgentState.listings[0],
    agent: {
      email: "preview.agent@example.com",
    },
  } as (typeof mismatchedAgentState.listings)[number];
  const mismatchedAgentPlan = buildPreviewRefreshPlan(snapshot, mismatchedAgentState, {
    ok: true,
    issues: [],
  });
  assert(
    !mismatchedAgentPlan.ok,
    "synthetic listing with mismatched agent must abort",
  );

  const locationCollisionState = makeStateFromSnapshot().state;
  locationCollisionState.locations.push({
    ...locationCollisionState.locations[0],
    id: "duplicate-location",
  });
  const locationCollisionPlan = buildPreviewRefreshPlan(
    snapshot,
    locationCollisionState,
    {
      ok: true,
      issues: [],
    },
  );
  assert(!locationCollisionPlan.ok, "canonical location tuple collision must abort");

  const subscriptionConflictState = makeStateFromSnapshot().state;
  subscriptionConflictState.subscriptionPlans[0] = {
    ...subscriptionConflictState.subscriptionPlans[0],
    name: "Conflict Basic",
    subscriptionCount: 1,
  };
  const subscriptionConflictPlan = buildPreviewRefreshPlan(
    snapshot,
    subscriptionConflictState,
    {
      ok: true,
      issues: [],
    },
  );
  assert(
    !subscriptionConflictPlan.ok,
    "referenced subscription plan conflict must abort",
  );

  const wrongLocationState = makeStateFromSnapshot().state;
  wrongLocationState.listings[0] = {
    ...wrongLocationState.listings[0],
    location: wrongLocationState.locations.find(
      (location) => location.id === "location-manual",
    )!,
  } as (typeof wrongLocationState.listings)[number];
  const wrongLocationPlan = buildPreviewRefreshPlan(snapshot, wrongLocationState, {
    ok: true,
    issues: [],
  });
  assert(
    !wrongLocationPlan.ok,
    "synthetic listing with wrong location tuple must abort",
  );
  assert(
    wrongLocationPlan.unknownRows.some((row) => row.includes("location tuple")),
    "wrong-location abort must identify the location tuple classification reason",
  );

  assertNoBroadDestructiveOperations();
}

async function runIntegrationChecks() {
  assertLocalMutationTarget();

  runCommand("npm", ["run", "prisma:seed"]);
  await createManualFixture();

  const expected = buildSyntheticBaselineSnapshot();
  const syntheticListing = await prisma.listing.findFirstOrThrow({
    where: {
      title: {
        startsWith: "Synthetic Demo:",
      },
    },
    select: {
      id: true,
      addressText: true,
      locationId: true,
    },
  });
  const manualLocation = await prisma.location.findFirstOrThrow({
    where: {
      town: "QA Junction",
      area: "Manual Preserve Area",
    },
    select: {
      id: true,
    },
  });

  await prisma.listing.update({
    where: {
      id: syntheticListing.id,
    },
    data: {
      locationId: manualLocation.id,
    },
  });

  const wrongLocationState = await loadPreviewRefreshState();
  const wrongLocationPlan = buildPreviewRefreshPlan(expected, wrongLocationState, {
    ok: true,
    issues: [],
  });
  assert(
    !wrongLocationPlan.ok,
    "live wrong-location fixture must mark preview refresh unsafe",
  );
  assert(
    wrongLocationPlan.unknownRows.some((row) => row.includes("location tuple")),
    "live wrong-location fixture must report the location tuple reason",
  );

  const locationIdBeforeBlockedApply = (
    await prisma.listing.findUniqueOrThrow({
      where: {
        id: syntheticListing.id,
      },
      select: {
        locationId: true,
      },
    })
  ).locationId;

  process.env.PRISMA_PREVIEW_REFRESH_CONFIRM =
    "REFRESH_VHEMBE_PREVIEW_SYNTHETIC_DATA";
  await expectRejects(
    () => runPreviewRefresh({ apply: true }),
    /could not be classified safely/i,
    "wrong-location apply must be blocked",
  );

  const locationIdAfterBlockedApply = (
    await prisma.listing.findUniqueOrThrow({
      where: {
        id: syntheticListing.id,
      },
      select: {
        locationId: true,
      },
    })
  ).locationId;
  assert(
    locationIdBeforeBlockedApply === locationIdAfterBlockedApply &&
      locationIdAfterBlockedApply === manualLocation.id,
    "blocked apply must leave the manual location relationship unchanged",
  );

  runCommand("npm", ["run", "prisma:seed"]);
  await createManualFixture();

  const initialFixtureSnapshot = await queryManualFixtureSnapshot();
  const dryRunTransactionSpy = installTransactionSpy();
  const initialRefresh = await runPreviewRefresh({ apply: false });
  dryRunTransactionSpy.restore();
  assert(
    dryRunTransactionSpy.calls.length === 0,
    "preview refresh dry-run must not open the apply transaction",
  );
  assert(
    initialRefresh.safeForPreviewRefresh,
    "manual fixture should still be safe for preview refresh",
  );
  assert(
    initialRefresh.transactionConfig.timeoutMs === 180_000 &&
      initialRefresh.transactionConfig.maxWaitMs === 30_000,
    "preview refresh dry-run must report the default transaction config",
  );
  assert(
    initialRefresh.transactionConfig.timeoutSource === "default" &&
      initialRefresh.transactionConfig.maxWaitSource === "default",
    "preview refresh dry-run must report the default transaction config sources",
  );
  assert(
    initialRefresh.inspection.auditLogCount === 1,
    "preview refresh inspection must preserve manual AuditLog rows",
  );
  assert(
    initialRefresh.inspection.leadCount === 1,
    "preview refresh inspection must preserve manual Lead rows",
  );

  const applyTransactionSpy = installTransactionSpy();
  await withEnvironmentOverridesAsync(
    {
      PRISMA_PREVIEW_REFRESH_TRANSACTION_TIMEOUT_MS: "45000",
    },
    async () => {
      const applyRefresh = await runPreviewRefresh({ apply: true });
      assert(
        applyRefresh.transactionConfig.timeoutMs === 45_000 &&
          applyRefresh.transactionConfig.timeoutSource === "env",
        "preview refresh apply must report the env-sourced timeout override",
      );
      assert(
        applyRefresh.transactionConfig.maxWaitMs === 30_000 &&
          applyRefresh.transactionConfig.maxWaitSource === "default",
        "preview refresh apply must keep the bounded default maxWait",
      );
    },
  );
  await runPreviewRefresh({ apply: true });
  applyTransactionSpy.restore();
  assert(
    applyTransactionSpy.calls.length === 2,
    "preview refresh apply should open one interactive transaction per apply run",
  );
  assert(
    applyTransactionSpy.calls[0]?.options?.timeout === 45_000 &&
      applyTransactionSpy.calls[0]?.options?.maxWait === 30_000,
    "preview refresh apply must pass the override timeout and default maxWait to Prisma",
  );
  assert(
    applyTransactionSpy.calls[1]?.options?.timeout === 180_000 &&
      applyTransactionSpy.calls[1]?.options?.maxWait === 30_000,
    "preview refresh apply must use the default timeout when no override is set",
  );

  const timeoutConfig = getPreviewRefreshTransactionConfig();
  const sleepTransactionResult = await prisma.$transaction(
    async (tx) => {
      const [result] = await tx.$queryRaw<Array<{ slept: number }>>`
        SELECT 1::int AS slept
        FROM pg_sleep(6)
      `;
      return result?.slept ?? 0;
    },
    {
      maxWait: timeoutConfig.maxWaitMs,
      timeout: timeoutConfig.timeoutMs,
    },
  );
  assert(
    sleepTransactionResult === 1,
    "local transaction should complete after six seconds with the preview refresh timeout config",
  );

  const postApplySnapshot = await queryManualFixtureSnapshot();
  assert(
    JSON.stringify(initialFixtureSnapshot) === JSON.stringify(postApplySnapshot),
    "manual fixture rows must remain unchanged across repeated applies",
  );

  const basicPlan = await prisma.subscriptionPlan.findUniqueOrThrow({
    where: {
      tier: "BASIC",
    },
    select: {
      id: true,
      name: true,
      priceCents: true,
      stripePriceId: true,
    },
  });
  await prisma.subscriptionPlan.update({
    where: {
      id: basicPlan.id,
    },
    data: {
      name: "Conflict Basic",
    },
  });
  const conflictRefresh = await runPreviewRefresh({ apply: false });
  assert(
    !conflictRefresh.safeForPreviewRefresh,
    "referenced subscription plan conflict must block refresh on the live fixture",
  );

  runCommand("npm", ["run", "prisma:seed"]);
  const [auditLogCount, leadCount, locationCount, listingCount, listingImageCount] =
    await Promise.all([
      prisma.auditLog.count(),
      prisma.lead.count(),
      prisma.location.count(),
      prisma.listing.count(),
      prisma.listingImage.count(),
    ]);
  assert(auditLogCount === 0, "local destructive seed must clear AuditLog rows");
  assert(leadCount === 0, "local destructive seed must clear Lead rows");
  assert(locationCount === 52, "local destructive seed must restore 52 locations");
  assert(listingCount === 50, "local destructive seed must restore 50 listings");
  assert(
    listingImageCount === 150,
    "local destructive seed must restore 150 listing images",
  );

  runCommand("npm", ["run", "verify:listing-images"]);
}

async function main() {
  try {
    await runUnitPlanningChecks();
    await runIntegrationChecks();
  } finally {
    await closePreviewRefreshClient();
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
