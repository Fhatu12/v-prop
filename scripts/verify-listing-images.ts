import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {
  ListingCategory,
  ListingStatus,
  PrismaClient,
  SaleType,
} from "@prisma/client";
import {
  rejectedVhembePropertyImageFilenames,
  vhembePropertyImageManifest,
} from "@/data/vhembe-property-image-manifest";
import { vhembeMunicipalities } from "@/lib/vhembe-locations";

const loadEnvFile = (
  process as NodeJS.Process & { loadEnvFile?: (path?: string) => void }
).loadEnvFile;

if (!process.env.DATABASE_URL && existsSync(".env.local")) {
  loadEnvFile?.(".env.local");
}

const prisma = new PrismaClient();
const repoRoot = process.cwd();
const publicImageDirectory = path.join(
  repoRoot,
  "public",
  "images",
  "listings",
  "vhembe",
);
const minimumWidth = 1200;
const minimumHeight = 900;
const maximumExpectedBytes = 500_000;

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function getListingUseTags(listing: {
  category: ListingCategory;
  propertyType: string;
}): string[] {
  if (listing.category === ListingCategory.LAND) {
    return ["vacant-land"];
  }

  if (listing.category === ListingCategory.FARM) {
    return ["farm-smallholding"];
  }

  if (listing.category === ListingCategory.COMMERCIAL) {
    if (listing.propertyType === "Warehouse") {
      return ["warehouse", "warehouse-secondary"];
    }

    if (listing.propertyType === "Office") {
      return ["office"];
    }

    return ["retail", "commercial-flex"];
  }

  if (listing.propertyType === "Townhouse") {
    return ["townhouse", "rental-unit"];
  }

  if (listing.propertyType === "Apartment/Flat") {
    return ["rental-unit", "townhouse"];
  }

  if (listing.propertyType === "Garden Cottage") {
    return ["garden-cottage", "residential-house"];
  }

  return ["residential-house"];
}

function walkFiles(directory: string): string[] {
  if (!existsSync(directory)) {
    return [];
  }

  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if ([".git", ".next", "coverage", "node_modules"].includes(entry.name)) {
        return [];
      }

      return walkFiles(entryPath);
    }

    return [entryPath];
  });
}

function getFilenameFromPath(imagePath: string): string {
  return imagePath.split("/").pop() ?? imagePath;
}

function getPrimaryImageUrl(listing: {
  listingImages: Array<{ url: string; sortOrder: number }>;
}): string {
  return listing.listingImages[0]?.url ?? "";
}

function assertUniquePrimaries(
  label: string,
  listings: Array<{
    id: string;
    title: string;
    listingImages: Array<{ url: string; sortOrder: number }>;
  }>,
): void {
  const seen = new Map<string, string>();

  listings.forEach((listing) => {
    const primaryUrl = getPrimaryImageUrl(listing);
    const previousTitle = seen.get(primaryUrl);
    assert(
      !previousTitle,
      `${label} repeats primary image ${getFilenameFromPath(primaryUrl)} for "${previousTitle}" and "${listing.title}"`,
    );
    seen.set(primaryUrl, listing.title);
  });
}

function assertNoAdjacentPrimaryRepeats(
  label: string,
  listings: Array<{
    id: string;
    title: string;
    listingImages: Array<{ url: string; sortOrder: number }>;
  }>,
): void {
  for (let index = 1; index < listings.length; index += 1) {
    const previous = listings[index - 1];
    const current = listings[index];
    const previousPrimary = getPrimaryImageUrl(previous);
    const currentPrimary = getPrimaryImageUrl(current);

    assert(
      previousPrimary !== currentPrimary,
      `${label} has adjacent primary repeat ${getFilenameFromPath(currentPrimary)} between "${previous.title}" and "${current.title}"`,
    );
  }
}

async function main() {
  assert(
    existsSync(publicImageDirectory),
    "Public Vhembe listing image directory must exist",
  );

  const canonicalMunicipalities = new Set(
    vhembeMunicipalities.map((municipality) => municipality.name),
  );
  const manifestFilenames = vhembePropertyImageManifest.map(
    (image) => image.filename,
  );
  const manifestPaths = vhembePropertyImageManifest.map(
    (image) => image.publicPath,
  );
  const manifestByPath = new Map(
    vhembePropertyImageManifest.map((image) => [image.publicPath, image]),
  );

  assert(
    new Set(manifestFilenames).size === manifestFilenames.length,
    "Manifest filenames must be unique",
  );
  assert(
    new Set(manifestPaths).size === manifestPaths.length,
    "Manifest public paths must be unique",
  );

  for (const image of vhembePropertyImageManifest) {
    assert(image.synthetic === true, `${image.filename} must be synthetic`);
    assert(
      image.qualityStatus === "approved",
      `${image.filename} must be approved`,
    );
    assert(
      image.publicPath === `/images/listings/vhembe/${image.filename}`,
      `${image.filename} public path must match canonical directory`,
    );
    assert(
      image.altText.trim().length > 0,
      `${image.filename} must have non-empty alt text`,
    );
    assert(
      !/^synthetic demonstration image of/i.test(image.altText.trim()),
      `${image.filename} alt text must describe visual content without the old synthetic prefix`,
    );
    assert(
      !image.altText.includes(image.filename),
      `${image.filename} alt text must not expose the raw filename`,
    );
    assert(
      canonicalMunicipalities.has(image.intendedMunicipality),
      `${image.filename} municipality must exist canonically`,
    );
    assert(
      !/[,&/]/.test(image.intendedMunicipality),
      `${image.filename} must not use a combined municipality value`,
    );
    assert(
      image.intendedMunicipality !== "Mutale",
      `${image.filename} must not use Mutale as municipality`,
    );
    if (/vuwani/i.test(image.intendedMarketNodeOrLocality)) {
      assert(
        image.intendedMunicipality === "Collins Chabane",
        `${image.filename} Vuwani mapping must use Collins Chabane`,
      );
    }

    const physicalPath = path.join(publicImageDirectory, image.filename);
    assert(existsSync(physicalPath), `${image.filename} must exist`);
    const metadata = await sharp(physicalPath, { failOn: "error" }).metadata();
    const sizeBytes = statSync(physicalPath).size;

    assert(metadata.format === "jpeg", `${image.filename} must be JPEG`);
    assert(
      (metadata.width ?? 0) >= minimumWidth &&
        (metadata.height ?? 0) >= minimumHeight,
      `${image.filename} dimensions must meet the accepted minimum`,
    );
    assert(!metadata.exif, `${image.filename} must not contain EXIF metadata`);
    assert(!metadata.xmp, `${image.filename} must not contain XMP metadata`);
    assert(
      sizeBytes <= maximumExpectedBytes,
      `${image.filename} file size is unexpectedly large`,
    );
  }

  const publicFilenames = readdirSync(publicImageDirectory)
    .filter((filename) => filename.endsWith(".jpg"))
    .sort();
  rejectedVhembePropertyImageFilenames.forEach((filename) => {
    assert(
      !publicFilenames.includes(filename),
      `Rejected image must not be public: ${filename}`,
    );
  });

  const repoFiles = walkFiles(repoRoot);
  const forbiddenArchive = repoFiles.find((file) =>
    /vhembe_property_images_individual\.zip$/i.test(file),
  );
  assert(!forbiddenArchive, "Source ZIP must not be committed in the repo");

  const committedSidecar = repoFiles.find((file) =>
    /composite|contact-sheet|processed-sheet/i.test(path.basename(file)),
  );
  assert(
    !committedSidecar,
    "Composite/contact-sheet evidence must stay out of repo",
  );

  const textFiles = repoFiles.filter((file) =>
    /\.(ts|tsx|js|jsx|json|css|sql)$/i.test(file),
  );
  const legacySeedPath = "/images" + "/seed/";
  const legacySeedReference = textFiles
    .filter((file) => file !== __filename)
    .find((file) => readFileSync(file, "utf8").includes(legacySeedPath));
  assert(
    !legacySeedReference,
    "Legacy seed illustration path remains in runtime text",
  );

  const listings = await prisma.listing.findMany({
    select: {
      id: true,
      title: true,
      saleType: true,
      status: true,
      category: true,
      propertyType: true,
      createdAt: true,
      publishedAt: true,
      images: true,
      location: {
        select: {
          town: true,
          area: true,
          localMunicipality: true,
          subArea: true,
        },
      },
      listingImages: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: {
          url: true,
          sortOrder: true,
        },
      },
    },
  });
  assert(listings.length === 50, "Expected exactly 50 seeded listings");

  const manifestAltTexts = new Set(
    vhembePropertyImageManifest.map((image) => image.altText.trim()),
  );
  assert(
    manifestAltTexts.size > 1,
    "Manifest alt text must not collapse to one repeated description",
  );

  const totalReuse = new Map<string, number>();
  const primaryReuse = new Map<string, number>();
  const resultSetRepeatedPrimaries: string[] = [];
  let primaryImageCount = 0;
  listings.forEach((listing) => {
    assert(
      listing.listingImages.length >= 1,
      `Listing must have a primary image: ${listing.id}`,
    );
    assert(
      listing.listingImages.length === 3,
      `Seed listing must retain three gallery images: ${listing.id}`,
    );
    primaryImageCount += 1;
    const urls = listing.listingImages.map((image) => image.url);
    assert(
      new Set(urls).size === urls.length,
      `Listing gallery must not duplicate image paths: ${listing.id}`,
    );
    const primaryUrl = urls[0];
    const primaryImage = manifestByPath.get(primaryUrl);
    assert(
      primaryImage,
      `Primary image URL must resolve through manifest: ${primaryUrl}`,
    );

    const primaryFilename = getFilenameFromPath(primaryUrl);
    primaryReuse.set(
      primaryFilename,
      (primaryReuse.get(primaryFilename) ?? 0) + 1,
    );
    urls.forEach((url) => {
      const filename = getFilenameFromPath(url);
      totalReuse.set(filename, (totalReuse.get(filename) ?? 0) + 1);
    });

    if (listing.propertyType === "Warehouse") {
      assert(
        primaryFilename !== "vhembe-commercial-05.jpg",
        "vhembe-commercial-05.jpg must not be the primary image for warehouse listings",
      );
      assert(
        primaryImage.category === "industrial",
        `Warehouse listing primary must use industrial imagery: ${listing.id}`,
      );
    }

    const useTags = getListingUseTags(listing);
    urls.forEach((url) => {
      const image = manifestByPath.get(url);
      assert(image, `Listing image URL must resolve through manifest: ${url}`);
      assert(
        image.altText.trim().length > 0,
        `Listing image URL must resolve a manifest alt description: ${url}`,
      );
      assert(
        image.allowedListingUseTags.some((tag) => useTags.includes(tag)),
        `Image category must be compatible with ${listing.propertyType}: ${url}`,
      );
    });

    if (listing.location.town === "Vuwani") {
      assert(
        listing.location.localMunicipality === "Collins Chabane",
        "Vuwani listings must remain under Collins Chabane",
      );
    }
  });

  const activeLiveListings = listings
    .filter(
      (listing) =>
        listing.status === ListingStatus.ACTIVE && listing.publishedAt !== null,
    )
    .sort(
      (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
    );
  const visibleResultCount = 4;
  const resultSets = [
    {
      label: "commercial for-sale initial visible results",
      requireUniqueVisiblePrimaries: true,
      listings: activeLiveListings.filter(
        (listing) =>
          listing.saleType === SaleType.FOR_SALE &&
          listing.category === ListingCategory.COMMERCIAL,
      ),
    },
    {
      label: "commercial to-rent initial visible results",
      requireUniqueVisiblePrimaries: true,
      listings: activeLiveListings.filter(
        (listing) =>
          listing.saleType === SaleType.TO_RENT &&
          listing.category === ListingCategory.COMMERCIAL,
      ),
    },
    {
      label: "Vuwani for-sale initial visible results",
      requireUniqueVisiblePrimaries: true,
      listings: activeLiveListings.filter(
        (listing) =>
          listing.saleType === SaleType.FOR_SALE &&
          listing.location.town === "Vuwani",
      ),
    },
    {
      label: "Musina for-sale initial visible results",
      requireUniqueVisiblePrimaries: false,
      listings: activeLiveListings.filter(
        (listing) =>
          listing.saleType === SaleType.FOR_SALE &&
          listing.location.localMunicipality === "Musina",
      ),
    },
    {
      label: "Makhado for-sale initial visible results",
      requireUniqueVisiblePrimaries: false,
      listings: activeLiveListings.filter(
        (listing) =>
          listing.saleType === SaleType.FOR_SALE &&
          listing.location.localMunicipality === "Makhado",
      ),
    },
    {
      label: "Thulamela for-sale initial visible results",
      requireUniqueVisiblePrimaries: false,
      listings: activeLiveListings.filter(
        (listing) =>
          listing.saleType === SaleType.FOR_SALE &&
          listing.location.localMunicipality === "Thulamela",
      ),
    },
    {
      label: "Collins Chabane for-sale initial visible results",
      requireUniqueVisiblePrimaries: false,
      listings: activeLiveListings.filter(
        (listing) =>
          listing.saleType === SaleType.FOR_SALE &&
          listing.location.localMunicipality === "Collins Chabane",
      ),
    },
  ];

  resultSets.forEach((resultSet) => {
    const visibleListings = resultSet.listings.slice(0, visibleResultCount);
    if (resultSet.requireUniqueVisiblePrimaries) {
      assertUniquePrimaries(resultSet.label, visibleListings);
    }
    assertNoAdjacentPrimaryRepeats(resultSet.label, resultSet.listings);

    const primaryFilenames = visibleListings.map((listing) =>
      getFilenameFromPath(getPrimaryImageUrl(listing)),
    );
    if (new Set(primaryFilenames).size !== primaryFilenames.length) {
      resultSetRepeatedPrimaries.push(resultSet.label);
    }
  });

  const [
    listingImageCount,
    orphanRows,
    mutaleLocationCount,
    locationCount,
    leadCount,
    auditLogCount,
    makondeLocationCount,
  ] = await Promise.all([
    prisma.listingImage.count(),
    prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM "ListingImage" li
      LEFT JOIN "Listing" l ON l."id" = li."listingId"
      WHERE l."id" IS NULL
    `,
    prisma.location.count({
      where: {
        district: "Vhembe",
        localMunicipality: "Mutale",
      },
    }),
    prisma.location.count(),
    prisma.lead.count(),
    prisma.auditLog.count(),
    prisma.location.count({
      where: {
        canonicalName: "Makonde",
        localMunicipality: "Collins Chabane",
        deferredReason: {
          not: null,
        },
      },
    }),
  ]);
  const orphanListingImageCount = Number(orphanRows[0]?.count ?? 0);
  const sortedTotalReuse = [...totalReuse.entries()].sort(
    (left, right) => right[1] - left[1] || left[0].localeCompare(right[0]),
  );
  const sortedPrimaryReuse = [...primaryReuse.entries()].sort(
    (left, right) => right[1] - left[1] || left[0].localeCompare(right[0]),
  );
  const assetsAboveEightAssignments = sortedTotalReuse.filter(
    ([, count]) => count > 8,
  );
  const statusCounts = listings.reduce<Record<string, number>>(
    (accumulator, listing) => {
      accumulator[listing.status] = (accumulator[listing.status] ?? 0) + 1;
      return accumulator;
    },
    {},
  );

  assert(listingImageCount === 150, "Expected 150 ListingImage rows");
  assert(locationCount === 52, "Expected 52 locations");
  assert(
    orphanListingImageCount === 0,
    "ListingImage rows must not be orphaned",
  );
  assert(mutaleLocationCount === 0, "Mutale must not be a municipality");
  assert(
    makondeLocationCount === 1,
    "Makonde must remain deferred under Collins Chabane",
  );
  assert(leadCount === 0, "Expected zero leads before browser verification");
  assert(
    auditLogCount === 0,
    "Expected zero audit logs before browser verification",
  );

  console.log(
    JSON.stringify(
      {
        ok: true,
        manifestCount: vhembePropertyImageManifest.length,
        publicImageCount: publicFilenames.length,
        listingCount: listings.length,
        primaryImageCount,
        listingImageCount,
        orphanListingImageCount,
        locationCount,
        leadCount,
        auditLogCount,
        statusCounts,
        reuseSummary: {
          highestTotalReuse: sortedTotalReuse[0] ?? null,
          highestPrimaryReuse: sortedPrimaryReuse[0] ?? null,
          assetsAboveEightAssignments,
          resultSetRepeatedPrimaries,
        },
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error("[verify:listing-images] failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
