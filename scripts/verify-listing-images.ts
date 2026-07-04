import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { ListingCategory, PrismaClient } from "@prisma/client";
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
      return ["warehouse"];
    }

    if (listing.propertyType === "Office") {
      return ["office"];
    }

    return ["retail"];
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
      category: true,
      propertyType: true,
      images: true,
      location: {
        select: {
          town: true,
          localMunicipality: true,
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
    const useTags = getListingUseTags(listing);
    urls.forEach((url) => {
      const image = manifestByPath.get(url);
      assert(image, `Listing image URL must resolve through manifest: ${url}`);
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

  const [listingImageCount, orphanRows, mutaleLocationCount] =
    await Promise.all([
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
    ]);
  const orphanListingImageCount = Number(orphanRows[0]?.count ?? 0);

  assert(listingImageCount === 150, "Expected 150 ListingImage rows");
  assert(
    orphanListingImageCount === 0,
    "ListingImage rows must not be orphaned",
  );
  assert(mutaleLocationCount === 0, "Mutale must not be a municipality");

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
