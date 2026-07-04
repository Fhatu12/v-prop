import { existsSync } from "node:fs";

const loadEnvFile = (
  process as NodeJS.Process & { loadEnvFile?: (path?: string) => void }
).loadEnvFile;

if (!process.env.DATABASE_URL && existsSync(".env.local")) {
  loadEnvFile?.(".env.local");
}

let disconnectPrisma: (() => Promise<void>) | null = null;

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function assertSameSet<T>(actual: Set<T>, expected: Set<T>, message: string) {
  assert(actual.size === expected.size, message);
  expected.forEach((value) => {
    assert(actual.has(value), message);
  });
}

async function main() {
  const [{ prisma }, listings, sitemapModule] = await Promise.all([
    import("@/lib/prisma"),
    import("@/lib/listings"),
    import("@/app/sitemap"),
  ]);
  disconnectPrisma = () => prisma.$disconnect();
  const {
    getVhembeLocationSelectorData,
    resolveVhembeTownByMunicipalitySlugs,
  } = listings;
  const sitemap = sitemapModule.default;

  const municipalities = await prisma.location.findMany({
    where: {
      province: "Limpopo",
      district: "Vhembe",
      localMunicipality: {
        not: null,
      },
      isSelectable: true,
    },
    select: {
      localMunicipality: true,
      town: true,
      subArea: true,
    },
  });

  const municipalityNames = new Set(
    municipalities
      .map((location) => location.localMunicipality)
      .filter(Boolean),
  );

  const expectedMunicipalities = new Set([
    "Musina",
    "Makhado",
    "Thulamela",
    "Collins Chabane",
  ]);
  assertSameSet(
    municipalityNames,
    expectedMunicipalities,
    "Expected exactly four canonical Vhembe municipalities",
  );
  assert(!municipalityNames.has("Mutale"), "Mutale must not be a municipality");

  const vuwaniLocations = await prisma.location.findMany({
    where: {
      town: "Vuwani",
      district: "Vhembe",
    },
    select: {
      localMunicipality: true,
      legacySlugs: true,
    },
  });
  assert(vuwaniLocations.length > 0, "Expected Vuwani locations");
  vuwaniLocations.forEach((location) => {
    assert(
      location.localMunicipality === "Collins Chabane",
      "Vuwani must be under Collins Chabane",
    );
  });

  const legacyVuwani = await resolveVhembeTownByMunicipalitySlugs(
    "makhado",
    "vuwani",
  );
  assert(legacyVuwani, "Legacy /makhado/vuwani route must resolve");
  assert(
    legacyVuwani.localMunicipality === "Collins Chabane",
    "Legacy Vuwani route must resolve to Collins Chabane",
  );

  const makonde = await prisma.location.findFirst({
    where: {
      subArea: "Makonde",
      district: "Vhembe",
    },
    select: {
      deferredReason: true,
    },
  });
  assert(makonde, "Expected existing Makonde sub-area record");
  assert(
    Boolean(makonde.deferredReason),
    "Makonde must remain explicitly deferred",
  );

  const aliases = await prisma.locationAlias.findMany({
    select: {
      name: true,
      slug: true,
      kind: true,
      location: {
        select: {
          town: true,
          localMunicipality: true,
        },
      },
    },
  });
  const aliasKeys = new Set(aliases.map((alias) => `${alias.kind}:${alias.slug}`));
  [
    "town:louis-trichardt",
    "town:makhado",
    "town:messina",
    "historical:former-mutale-area",
    "legacy-route:makhado-vuwani",
  ].forEach((key) => {
    assert(aliasKeys.has(key), `Missing alias ${key}`);
  });

  const aliasesByKey = aliases.reduce<
    Record<string, Array<{ town: string; localMunicipality: string | null }>>
  >((accumulator, alias) => {
    const key = `${alias.kind}:${alias.slug}`;
    accumulator[key] = accumulator[key] ?? [];
    accumulator[key].push(alias.location);
    return accumulator;
  }, {});
  Object.entries(aliasesByKey)
    .filter(([key]) => !key.startsWith("paired-node:"))
    .forEach(([key, locations]) => {
      assert(locations.length === 1, `Direct alias must resolve once: ${key}`);
    });

  const expectedPairedAliases: Record<string, string[]> = {
    "paired-node:tshilamba-tshandama": ["Tshandama", "Tshilamba"],
    "paired-node:vhufuli-tshitereke": ["Tshitereke", "Vhufuli"],
  };
  Object.entries(expectedPairedAliases).forEach(([key, expectedTowns]) => {
    const actualTowns = new Set(
      (aliasesByKey[key] ?? []).map((location) => location.town),
    );
    assertSameSet(
      actualTowns,
      new Set(expectedTowns),
      `Paired alias must resolve only to approved child localities: ${key}`,
    );
  });
  Object.entries(aliasesByKey)
    .filter(([key]) => key.startsWith("paired-node:"))
    .forEach(([key]) => {
      assert(
        Object.hasOwn(expectedPairedAliases, key),
        `Unexpected paired-node alias: ${key}`,
      );
    });

  const pairedLocalities = await prisma.location.findMany({
    where: {
      town: {
        in: ["Tshilamba", "Tshandama", "Vhufuli", "Tshitereke"],
      },
    },
    select: {
      town: true,
      localMunicipality: true,
    },
  });
  ["Tshilamba", "Tshandama", "Vhufuli", "Tshitereke"].forEach((town) => {
    assert(
      pairedLocalities.some((location) => location.town === town),
      `Missing paired child locality: ${town}`,
    );
  });

  const selectorData = await getVhembeLocationSelectorData();
  const municipalityOptionNames = selectorData.localMunicipalityOptions.map(
    (option) => option.localMunicipality,
  );
  assert(
    new Set(municipalityOptionNames).size === municipalityOptionNames.length,
    "Duplicate municipality selector options found",
  );
  assert(
    municipalityOptionNames.includes("Musina"),
    "Musina must appear in selector options",
  );
  assert(
    selectorData.townOptionsByMunicipality["Collins Chabane"]?.includes(
      "Vuwani",
    ),
    "Vuwani must appear under Collins Chabane selector options",
  );
  const thulamelaTownOptions = selectorData.townOptionsByMunicipality.Thulamela ?? [];
  ["Tshilamba", "Tshandama", "Vhufuli", "Tshitereke"].forEach((town) => {
    assert(
      thulamelaTownOptions.includes(town),
      `Paired child locality must remain selectable: ${town}`,
    );
  });
  const selectorTownOptions = Object.values(
    selectorData.townOptionsByMunicipality,
  ).flat();
  ["Tshilamba-Tshandama", "Vhufuli-Tshitereke"].forEach((aliasName) => {
    assert(
      !selectorTownOptions.includes(aliasName),
      `Paired alias must not appear as a canonical selector option: ${aliasName}`,
    );
  });

  const routes = await sitemap();
  const routeUrls = routes.map((route) => route.url);
  assert(
    !routeUrls.some((url) => url.includes("/areas/limpopo/vhembe/makhado/vuwani")),
    "Sitemap must not include legacy Makhado/Vuwani URL",
  );
  assert(
    routeUrls.some((url) =>
      url.includes("/areas/limpopo/vhembe/collins-chabane/vuwani"),
    ),
    "Sitemap must include canonical Collins Chabane/Vuwani URL",
  );

  const orphanRowsPromise = prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS count
    FROM "Listing" l
    LEFT JOIN "Location" loc ON loc."id" = l."locationId"
    WHERE loc."id" IS NULL
  `;
  const [locationCount, listingCount, orphanRows] = await Promise.all([
    prisma.location.count(),
    prisma.listing.count(),
    orphanRowsPromise,
  ]);
  const orphanListingCount = Number(orphanRows[0]?.count ?? 0);

  assert(locationCount === 52, "Expected exactly 52 seeded Location rows");
  assert(listingCount === 50, "Expected exactly 50 seeded Listing rows");
  assert(municipalityNames.size === 4, "Expected exactly four municipalities");
  assert(orphanListingCount === 0, "Listings must retain location FKs");
  console.log(
    JSON.stringify(
      {
        ok: true,
        locationCount,
        listingCount,
        municipalityCount: municipalityNames.size,
        aliasCount: aliases.length,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error("[verify:vhembe-locations] failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectPrisma?.();
  });
