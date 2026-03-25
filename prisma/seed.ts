import {
  ListingCategory,
  ListingStatus,
  PrismaClient,
  SaleType,
} from "@prisma/client";
import { hash } from "bcryptjs";
import { existsSync } from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();

type SeedListing = {
  title: string;
  description: string;
  price: number;
  saleType: SaleType;
  category: ListingCategory;
  propertyType: string;
  bedrooms: number | null;
  bathrooms: number | null;
  parking: number | null;
  erfSize: number | null;
  floorSize: number | null;
  addressText: string;
  lat: number | null;
  lng: number | null;
  images: string[];
  featured?: boolean;
  publishedAt?: Date | null;
  status: ListingStatus;
  locationKey: string;
  agentKey: string;
};

type IdpSubAreaEntry = {
  slug: string;
  name: string;
};

const vhembeTownExpansionByMunicipality: Record<string, string[]> = {
  makhado: ["Dzanani", "Vuwani", "Tshakhuma", "Waterpoort"],
  thulamela: ["Sibasa", "Mukula", "Tshisaulu"],
  musina: ["Tshipise", "Madimbo", "Folovhodwe"],
  "collins-chabane": ["Mavambe", "Mahatlani", "Banye"],
};

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const vhembeIdpSubAreaMap: Record<string, Record<string, IdpSubAreaEntry[]>> = {
  makhado: {
    "louis-trichardt-makhado": [
      { slug: "tshakhuma", name: "Tshakhuma" },
      { slug: "dzanani", name: "Dzanani" },
      { slug: "vuwani", name: "Vuwani" },
      { slug: "elim", name: "Elim" },
      { slug: "waterval", name: "Waterval" },
      { slug: "nzhelele", name: "Nzhelele" },
    ],
    dzanani: [
      { slug: "dzanani-central", name: "Dzanani Central" },
      { slug: "madombidzha", name: "Madombidzha" },
      { slug: "thenzheni", name: "Thenzheni" },
      { slug: "sinthumule", name: "Sinthumule" },
    ],
    vuwani: [
      { slug: "vuwani-central", name: "Vuwani Central" },
      { slug: "makonde", name: "Makonde" },
      { slug: "shivhazwaulu", name: "Shivhazwaulu" },
      { slug: "mphaila", name: "Mphaila" },
    ],
    tshakhuma: [
      { slug: "tshakhuma-central", name: "Tshakhuma Central" },
      { slug: "thengwe", name: "Thengwe" },
      { slug: "miluwani", name: "Miluwani" },
      { slug: "mamburu", name: "Mamburu" },
    ],
    waterpoort: [
      { slug: "waterpoort-central", name: "Waterpoort Central" },
      { slug: "dendron-road", name: "Dendron Road" },
      { slug: "wyliespoort", name: "Wyliespoort" },
      { slug: "maaldrift", name: "Maaldrift" },
    ],
  },
  thulamela: {
    thohoyandou: [
      { slug: "sibasa", name: "Sibasa" },
      { slug: "muledane", name: "Muledane" },
      { slug: "maniini", name: "Maniini" },
      { slug: "tshisahulu", name: "Tshisahulu" },
      { slug: "lukau", name: "Lukau" },
      { slug: "mavhunga", name: "Mavhunga" },
    ],
    sibasa: [
      { slug: "sibasa-zone-1", name: "Sibasa Zone 1" },
      { slug: "sibasa-zone-2", name: "Sibasa Zone 2" },
      { slug: "sibasa-zone-3", name: "Sibasa Zone 3" },
      { slug: "sibasa-zone-4", name: "Sibasa Zone 4" },
    ],
    mukula: [
      { slug: "mukula-central", name: "Mukula Central" },
      { slug: "mukula-north", name: "Mukula North" },
      { slug: "mukula-west", name: "Mukula West" },
      { slug: "mukula-east", name: "Mukula East" },
    ],
    tshisaulu: [
      { slug: "tshisaulu-central", name: "Tshisaulu Central" },
      { slug: "tshisaulu-east", name: "Tshisaulu East" },
      { slug: "tshisaulu-west", name: "Tshisaulu West" },
      { slug: "tshisaulu-north", name: "Tshisaulu North" },
    ],
  },
  musina: {
    musina: [
      { slug: "nancefield", name: "Nancefield" },
      { slug: "town-centre", name: "Town Centre" },
      { slug: "madimbo", name: "Madimbo" },
      { slug: "tshamutumbu", name: "Tshamutumbu" },
      { slug: "folovhodwe", name: "Folovhodwe" },
      { slug: "bohwana", name: "Bohwana" },
    ],
    tshipise: [
      { slug: "tshipise-central", name: "Tshipise Central" },
      { slug: "tshipise-east", name: "Tshipise East" },
      { slug: "tshipise-west", name: "Tshipise West" },
      { slug: "tshipise-south", name: "Tshipise South" },
    ],
    madimbo: [
      { slug: "madimbo-central", name: "Madimbo Central" },
      { slug: "madimbo-east", name: "Madimbo East" },
      { slug: "madimbo-west", name: "Madimbo West" },
      { slug: "madimbo-south", name: "Madimbo South" },
    ],
    folovhodwe: [
      { slug: "folovhodwe-central", name: "Folovhodwe Central" },
      { slug: "folovhodwe-east", name: "Folovhodwe East" },
      { slug: "folovhodwe-west", name: "Folovhodwe West" },
      { slug: "folovhodwe-south", name: "Folovhodwe South" },
    ],
  },
  "collins-chabane": {
    malamulele: [
      { slug: "section-a", name: "Section A" },
      { slug: "section-c", name: "Section C" },
      { slug: "section-e", name: "Section E" },
      { slug: "xipamanine", name: "Xipamanine" },
      { slug: "gumbani", name: "Gumbani" },
      { slug: "riyani", name: "Riyani" },
    ],
    mavambe: [
      { slug: "mavambe-central", name: "Mavambe Central" },
      { slug: "mavambe-east", name: "Mavambe East" },
      { slug: "mavambe-west", name: "Mavambe West" },
      { slug: "mavambe-south", name: "Mavambe South" },
    ],
    mahatlani: [
      { slug: "mahatlani-central", name: "Mahatlani Central" },
      { slug: "mahatlani-east", name: "Mahatlani East" },
      { slug: "mahatlani-west", name: "Mahatlani West" },
      { slug: "mahatlani-south", name: "Mahatlani South" },
    ],
    banye: [
      { slug: "banye-central", name: "Banye Central" },
      { slug: "banye-east", name: "Banye East" },
      { slug: "banye-west", name: "Banye West" },
      { slug: "banye-south", name: "Banye South" },
    ],
  },
};

const houseListingImagePaths = [
  "/images/listings/houses/house-01.jpg",
  "/images/listings/houses/house-02.jpg",
  "/images/listings/houses/house-03.jpg",
  "/images/listings/houses/house-04.jpg",
  "/images/listings/houses/house-05.jpg",
  "/images/listings/houses/house-06.jpg",
  "/images/listings/houses/house-07.jpg",
  "/images/listings/houses/house-08.jpg",
];

const landListingImagePaths = [
  "/images/listings/land/land-01.jpg",
  "/images/listings/land/land-02.jpg",
  "/images/listings/land/land-03.jpg",
  "/images/listings/land/land-04.jpg",
  "/images/listings/land/land-05.jpg",
  "/images/listings/land/land-06.jpg",
  "/images/listings/land/land-07.jpg",
  "/images/listings/land/land-08.jpg",
];

const commercialListingImagePaths = [
  "/images/listings/commercial/commercial-01.jpg",
  "/images/listings/commercial/commercial-02.jpg",
  "/images/listings/commercial/commercial-03.jpg",
  "/images/listings/commercial/commercial-04.jpg",
  "/images/listings/commercial/commercial-05.jpg",
  "/images/listings/commercial/commercial-06.jpg",
  "/images/listings/commercial/commercial-07.jpg",
  "/images/listings/commercial/commercial-08.jpg",
];

const localSeedFallbackImagePath = "/images/placeholders/placeholder-land.jpg";
const publicDirectoryPath = path.resolve(process.cwd(), "public");

function resolveSeedImagePath(imagePath: string): string {
  const normalizedPath = imagePath.trim();
  if (!normalizedPath.startsWith("/images/")) {
    return localSeedFallbackImagePath;
  }

  const absolutePath = path.join(publicDirectoryPath, normalizedPath.slice(1));
  return existsSync(absolutePath) ? normalizedPath : localSeedFallbackImagePath;
}

function getDicebearFunEmojiAvatarUrl(seed: string): string {
  return `https://api.dicebear.com/9.x/fun-emoji/svg?seed=${encodeURIComponent(seed)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf&eyes=cute,wink,wink2,stars&mouth=wideSmile,smileTeeth,lilSmile,smileLol`;
}

function getSeedListingImages(
  category: ListingCategory,
  listingIndex: number,
): string[] {
  const sourceImages =
    category === ListingCategory.COMMERCIAL
      ? commercialListingImagePaths
      : category === ListingCategory.FARM || category === ListingCategory.LAND
        ? landListingImagePaths
        : houseListingImagePaths;
  const startIndex = (listingIndex * 2) % sourceImages.length;

  return [
    sourceImages[startIndex],
    sourceImages[(startIndex + 1) % sourceImages.length],
    sourceImages[(startIndex + 2) % sourceImages.length],
    sourceImages[(startIndex + 3) % sourceImages.length],
  ];
}

function getResolvedSeedListingImages(
  listing: SeedListing,
  listingIndex: number,
): string[] {
  const fallbackImages = getSeedListingImages(listing.category, listingIndex).map(
    resolveSeedImagePath,
  );

  const hasLocalImagePaths = listing.images.some((imagePath) =>
    imagePath.trim().startsWith("/images/"),
  );
  if (!hasLocalImagePaths) {
    return fallbackImages;
  }

  const preferredImages = listing.images
    .map(resolveSeedImagePath)
    .filter((imagePath, index, allImagePaths) => {
      if (imagePath === localSeedFallbackImagePath) {
        return false;
      }
      return allImagePaths.indexOf(imagePath) === index;
    });

  const mergedImages = [...preferredImages, ...fallbackImages];
  return mergedImages.slice(0, 4);
}

async function main() {
  await prisma.paymentEvent.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.subscriptionPlan.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.listingImage.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.development.deleteMany();
  await prisma.agent.deleteMany();
  await prisma.location.deleteMany();

  const baseLocationInputs = [
    {
      province: "Limpopo",
      district: "Vhembe",
      localMunicipality: "thulamela",
      town: "Thohoyandou",
      area: "Sibasa",
    },
    {
      province: "Limpopo",
      district: "Vhembe",
      localMunicipality: "thulamela",
      town: "Thohoyandou",
      area: "Maniini",
    },
    {
      province: "Limpopo",
      district: "Vhembe",
      localMunicipality: "makhado",
      town: "Louis Trichardt (Makhado)",
      area: "Newtown",
    },
    {
      province: "Limpopo",
      district: "Vhembe",
      localMunicipality: "makhado",
      town: "Louis Trichardt (Makhado)",
      area: "Songozwi",
    },
    {
      province: "Limpopo",
      district: "Vhembe",
      localMunicipality: "musina",
      town: "Musina",
      area: "Nancefield",
    },
    {
      province: "Limpopo",
      district: "Vhembe",
      localMunicipality: "collins-chabane",
      town: "Malamulele",
      area: "Section E",
    },
  ];
  const expansionLocationInputs = Object.entries(
    vhembeTownExpansionByMunicipality,
  ).flatMap(([localMunicipality, towns]) =>
    towns.map((town) => ({
      province: "Limpopo",
      district: "Vhembe",
      localMunicipality,
      town,
      area: town,
    })),
  );
  const locations = await Promise.all(
    [...baseLocationInputs, ...expansionLocationInputs].map((location) =>
      prisma.location.create({ data: location }),
    ),
  );

  const agents = await Promise.all([
    prisma.agent.create({
      data: {
        name: "Lufuno Nemagwede",
        phone: "+27 82 456 1111",
        email: "lufuno@vprop.co.za",
        agencyName: "Vhembe Prime Realty",
        avatarUrl: getDicebearFunEmojiAvatarUrl("lufuno"),
      },
    }),
    prisma.agent.create({
      data: {
        name: "Mpho Sigwavhulimu",
        phone: "+27 83 555 2222",
        email: "mpho@vprop.co.za",
        agencyName: "Limpopo Nest Properties",
        avatarUrl: getDicebearFunEmojiAvatarUrl("mpho"),
      },
    }),
    prisma.agent.create({
      data: {
        name: "Tshifhiwa Mulaudzi",
        phone: "+27 84 999 3333",
        email: "tshifhiwa@vprop.co.za",
        agencyName: "North Gate Commercial",
        avatarUrl: getDicebearFunEmojiAvatarUrl("tshifhiwa"),
      },
    }),
  ]);

  const locationByKey = Object.fromEntries(
    locations.map((location) => [
      `${location.town}|${location.area}`,
      location,
    ]),
  );
  const locationByCompositeKey = new Map(
    locations.map((location) => [
      [
        location.province,
        location.district,
        location.localMunicipality ?? "",
        location.town,
        location.area,
        location.subArea ?? "",
      ].join("|"),
      location,
    ]),
  );
  const subAreaRoundRobinByTown = new Map<string, number>();
  const seededSubAreasByTown = new Map<string, Set<string>>();

  async function resolveListingLocationId(
    locationKey: string,
  ): Promise<string> {
    const baseLocation = locationByKey[locationKey];
    if (!baseLocation) {
      throw new Error(`Unknown location key in seed listing: ${locationKey}`);
    }

    const localMunicipality = baseLocation.localMunicipality ?? "";
    const townSlug = toSlug(baseLocation.town);
    const subAreaCandidates =
      vhembeIdpSubAreaMap[localMunicipality]?.[townSlug] ?? [];

    if (subAreaCandidates.length === 0) {
      return baseLocation.id;
    }

    const roundRobinKey = `${localMunicipality}|${townSlug}`;
    const currentIndex = subAreaRoundRobinByTown.get(roundRobinKey) ?? 0;
    const selectedSubArea =
      subAreaCandidates[currentIndex % subAreaCandidates.length];
    subAreaRoundRobinByTown.set(roundRobinKey, currentIndex + 1);

    const summaryKey = `${localMunicipality}|${baseLocation.town}`;
    if (!seededSubAreasByTown.has(summaryKey)) {
      seededSubAreasByTown.set(summaryKey, new Set<string>());
    }
    seededSubAreasByTown.get(summaryKey)?.add(selectedSubArea.slug);

    const compositeKey = [
      baseLocation.province,
      baseLocation.district,
      localMunicipality,
      baseLocation.town,
      baseLocation.area,
      selectedSubArea.slug,
    ].join("|");

    const cachedLocation = locationByCompositeKey.get(compositeKey);
    if (cachedLocation) {
      return cachedLocation.id;
    }

    const createdLocation = await prisma.location.create({
      data: {
        province: baseLocation.province,
        district: baseLocation.district,
        localMunicipality: baseLocation.localMunicipality,
        town: baseLocation.town,
        area: baseLocation.area,
        subArea: selectedSubArea.slug,
      },
    });
    locationByCompositeKey.set(compositeKey, createdLocation);
    return createdLocation.id;
  }

  const agentByKey = Object.fromEntries(
    agents.map((agent) => [agent.email.split("@")[0], agent]),
  );

  const stripePriceIdBasic =
    (process.env.STRIPE_PRICE_ID_BASIC || "").trim() ||
    "price_placeholder_basic";
  await prisma.subscriptionPlan.create({
    data: {
      tier: "BASIC",
      name: "Basic",
      priceCents: 9900,
      stripePriceId: stripePriceIdBasic,
    },
  });

  const seedAgentEmail = (process.env.SEED_AGENT_EMAIL || "")
    .trim()
    .toLowerCase();
  const seedAgentPassword = (process.env.SEED_AGENT_PASSWORD || "").trim();
  if (
    seedAgentEmail &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(seedAgentEmail) &&
    seedAgentPassword.length >= 8 &&
    seedAgentPassword.length <= 120
  ) {
    const passwordHash = await hash(seedAgentPassword, 12);
    await prisma.agentUser.create({
      data: {
        email: seedAgentEmail,
        passwordHash,
        agentId: agents[0].id,
      },
    });
  }

  const listings: SeedListing[] = [
    {
      title: "Family Home with Garden in Sibasa",
      description:
        "A spacious three-bedroom home near schools and shopping in Sibasa.",
      price: 1380000,
      saleType: SaleType.FOR_SALE,
      category: ListingCategory.RESIDENTIAL,
      propertyType: "House",
      bedrooms: 3,
      bathrooms: 2,
      parking: 2,
      erfSize: 620,
      floorSize: 210,
      addressText: "17 Mphaphuli Street, Sibasa",
      lat: -22.949,
      lng: 30.484,
      images: [
        "https://picsum.photos/seed/vprop-1/1200/800",
        "https://picsum.photos/seed/vprop-1b/1200/800",
      ],
      featured: true,
      publishedAt: new Date("2026-01-20T09:00:00Z"),
      status: ListingStatus.ACTIVE,
      locationKey: "Thohoyandou|Sibasa",
      agentKey: "lufuno",
    },
    {
      title: "Modern Flat Close to University",
      description:
        "Two-bedroom apartment with secure parking and open-plan kitchen.",
      price: 820000,
      saleType: SaleType.FOR_SALE,
      category: ListingCategory.RESIDENTIAL,
      propertyType: "Apartment/Flat",
      bedrooms: 2,
      bathrooms: 1,
      parking: 1,
      erfSize: null,
      floorSize: 74,
      addressText: "5 Maniini Heights, Thohoyandou",
      lat: -22.965,
      lng: 30.451,
      images: [
        "https://picsum.photos/seed/vprop-2/1200/800",
        "https://picsum.photos/seed/vprop-2b/1200/800",
        "https://picsum.photos/seed/vprop-2c/1200/800",
      ],
      featured: true,
      publishedAt: new Date("2026-01-25T09:00:00Z"),
      status: ListingStatus.ACTIVE,
      locationKey: "Thohoyandou|Maniini",
      agentKey: "mpho",
    },
    {
      title: "Vacant Land in Songozwi Extension",
      description:
        "Well-positioned stand suitable for a family home or small investment build.",
      price: 295000,
      saleType: SaleType.FOR_SALE,
      category: ListingCategory.LAND,
      propertyType: "Vacant Land/Plot",
      bedrooms: null,
      bathrooms: null,
      parking: null,
      erfSize: 850,
      floorSize: null,
      addressText: "Plot 114 Songozwi Extension",
      lat: -23.046,
      lng: 29.903,
      images: [
        "https://picsum.photos/seed/vprop-3/1200/800",
        "https://picsum.photos/seed/vprop-3b/1200/800",
        "https://picsum.photos/seed/vprop-3c/1200/800",
      ],
      status: ListingStatus.ACTIVE,
      locationKey: "Louis Trichardt (Makhado)|Songozwi",
      agentKey: "lufuno",
    },
    {
      title: "Operating Citrus Farm near Musina",
      description:
        "Income-generating farm with irrigation rights and worker accommodation.",
      price: 5400000,
      saleType: SaleType.FOR_SALE,
      category: ListingCategory.FARM,
      propertyType: "Farm",
      bedrooms: 4,
      bathrooms: 3,
      parking: 4,
      erfSize: 420000,
      floorSize: 380,
      addressText: "R525 North, Musina",
      lat: -22.34,
      lng: 30.04,
      images: [
        "https://picsum.photos/seed/vprop-4/1200/800",
        "https://picsum.photos/seed/vprop-4b/1200/800",
      ],
      featured: true,
      publishedAt: new Date("2026-01-18T09:00:00Z"),
      status: ListingStatus.ACTIVE,
      locationKey: "Musina|Nancefield",
      agentKey: "mpho",
    },
    {
      title: "Three-Bed Rental in Malamulele",
      description: "Neat rental home with prepaid electricity and fenced yard.",
      price: 7800,
      saleType: SaleType.TO_RENT,
      category: ListingCategory.RESIDENTIAL,
      propertyType: "House",
      bedrooms: 3,
      bathrooms: 2,
      parking: 1,
      erfSize: 450,
      floorSize: 160,
      addressText: "27 Main Road, Section E",
      lat: -23.012,
      lng: 30.664,
      images: [
        "https://picsum.photos/seed/vprop-5/1200/800",
        "https://picsum.photos/seed/vprop-5b/1200/800",
        "https://picsum.photos/seed/vprop-5c/1200/800",
      ],
      status: ListingStatus.ACTIVE,
      locationKey: "Malamulele|Section E",
      agentKey: "lufuno",
    },
    {
      title: "Rental Flat in Makhado Newtown",
      description:
        "Sunny one-bedroom flat with private entrance and reliable water backup.",
      price: 5600,
      saleType: SaleType.TO_RENT,
      category: ListingCategory.RESIDENTIAL,
      propertyType: "Apartment/Flat",
      bedrooms: 1,
      bathrooms: 1,
      parking: 1,
      erfSize: null,
      floorSize: 58,
      addressText: "31 Newtown Street, Makhado",
      lat: -23.055,
      lng: 29.893,
      images: [
        "https://picsum.photos/seed/vprop-6/1200/800",
        "https://picsum.photos/seed/vprop-6b/1200/800",
        "https://picsum.photos/seed/vprop-6c/1200/800",
      ],
      status: ListingStatus.ACTIVE,
      locationKey: "Louis Trichardt (Makhado)|Newtown",
      agentKey: "mpho",
    },
    {
      title: "Retail Shop Front in Makhado CBD",
      description:
        "Street-facing retail space with high foot traffic and storage.",
      price: 2100000,
      saleType: SaleType.FOR_SALE,
      category: ListingCategory.COMMERCIAL,
      propertyType: "Retail",
      bedrooms: null,
      bathrooms: 2,
      parking: 8,
      erfSize: 900,
      floorSize: 320,
      addressText: "95 Krogh Street, Makhado",
      lat: -23.046,
      lng: 29.903,
      images: [
        "https://picsum.photos/seed/vprop-7/1200/800",
        "https://picsum.photos/seed/vprop-7b/1200/800",
      ],
      featured: true,
      publishedAt: new Date("2026-01-16T09:00:00Z"),
      status: ListingStatus.ACTIVE,
      locationKey: "Louis Trichardt (Makhado)|Newtown",
      agentKey: "tshifhiwa",
    },
    {
      title: "Office Suite To Let in Thohoyandou",
      description:
        "First-floor office suite with reception area and fibre-ready setup.",
      price: 22000,
      saleType: SaleType.TO_RENT,
      category: ListingCategory.COMMERCIAL,
      propertyType: "Office",
      bedrooms: null,
      bathrooms: 1,
      parking: 6,
      erfSize: null,
      floorSize: 180,
      addressText: "12 Mphephu Drive, Thohoyandou",
      lat: -22.954,
      lng: 30.452,
      images: [
        "https://picsum.photos/seed/vprop-8/1200/800",
        "https://picsum.photos/seed/vprop-8b/1200/800",
        "https://picsum.photos/seed/vprop-8c/1200/800",
      ],
      status: ListingStatus.ACTIVE,
      locationKey: "Thohoyandou|Sibasa",
      agentKey: "tshifhiwa",
    },
    {
      title: "Warehouse Yard in Musina Logistics Zone",
      description:
        "Secure warehouse with roller doors and fenced truck access yard.",
      price: 32000,
      saleType: SaleType.TO_RENT,
      category: ListingCategory.COMMERCIAL,
      propertyType: "Warehouse",
      bedrooms: null,
      bathrooms: 2,
      parking: 10,
      erfSize: 2400,
      floorSize: 620,
      addressText: "1 Border Freight Road, Musina",
      lat: -22.347,
      lng: 30.04,
      images: ["https://picsum.photos/seed/vprop-9/1200/800"],
      status: ListingStatus.ACTIVE,
      locationKey: "Musina|Nancefield",
      agentKey: "tshifhiwa",
    },
    {
      title: "Mixed-Use Building For Sale",
      description:
        "Ground-floor retail with upper-level office suites and stable tenancy.",
      price: 4650000,
      saleType: SaleType.FOR_SALE,
      category: ListingCategory.COMMERCIAL,
      propertyType: "Mixed Use",
      bedrooms: null,
      bathrooms: 4,
      parking: 14,
      erfSize: 1350,
      floorSize: 780,
      addressText: "28 Songozwi Drive, Makhado",
      lat: -23.045,
      lng: 29.901,
      images: ["https://picsum.photos/seed/vprop-10/1200/800"],
      featured: true,
      publishedAt: new Date("2026-01-14T09:00:00Z"),
      status: ListingStatus.ACTIVE,
      locationKey: "Louis Trichardt (Makhado)|Songozwi",
      agentKey: "tshifhiwa",
    },
    {
      title: "Ridge View Development Phase 1",
      description:
        "Serviced stands in a planned residential development with phased release.",
      price: 0,
      saleType: SaleType.FOR_SALE,
      category: ListingCategory.DEVELOPMENT,
      propertyType: "Development",
      bedrooms: null,
      bathrooms: null,
      parking: null,
      erfSize: 500,
      floorSize: null,
      addressText: "Ridge View Estate, Thohoyandou",
      lat: -22.958,
      lng: 30.446,
      images: ["https://picsum.photos/seed/vprop-11/1200/800"],
      publishedAt: null,
      status: ListingStatus.DRAFT,
      locationKey: "Thohoyandou|Maniini",
      agentKey: "lufuno",
    },
    {
      title: "Estate Home Awaiting Review",
      description:
        "Four-bedroom family listing submitted for admin review and publication.",
      price: 1840000,
      saleType: SaleType.FOR_SALE,
      category: ListingCategory.RESIDENTIAL,
      propertyType: "House",
      bedrooms: 4,
      bathrooms: 2,
      parking: 2,
      erfSize: 700,
      floorSize: 240,
      addressText: "9 Maungani Crescent, Thohoyandou",
      lat: -22.958,
      lng: 30.448,
      images: [
        "https://picsum.photos/seed/vprop-13/1200/800",
        "https://picsum.photos/seed/vprop-13b/1200/800",
        "https://picsum.photos/seed/vprop-13c/1200/800",
      ],
      publishedAt: null,
      status: ListingStatus.PENDING_REVIEW,
      locationKey: "Thohoyandou|Sibasa",
      agentKey: "lufuno",
    },
    {
      title: "Townhouse Rental with Backup Water",
      description:
        "Two-bedroom townhouse in a secure complex with communal play area.",
      price: 7200,
      saleType: SaleType.TO_RENT,
      category: ListingCategory.RESIDENTIAL,
      propertyType: "Townhouse",
      bedrooms: 2,
      bathrooms: 1,
      parking: 1,
      erfSize: null,
      floorSize: 88,
      addressText: "7 Heritage Close, Thohoyandou",
      lat: -22.964,
      lng: 30.455,
      images: ["https://picsum.photos/seed/vprop-12/1200/800"],
      featured: true,
      publishedAt: new Date("2026-01-22T09:00:00Z"),
      status: ListingStatus.ACTIVE,
      locationKey: "Thohoyandou|Maniini",
      agentKey: "mpho",
    },
  ];

  const expansionAgentKeys = ["lufuno", "mpho", "tshifhiwa"] as const;
  const expandedTownListings: SeedListing[] = Object.entries(
    vhembeTownExpansionByMunicipality,
  ).flatMap(([localMunicipality, towns], municipalityIndex) =>
    towns.flatMap((town, townIndex) => {
      const listingSeed = municipalityIndex * 20 + townIndex;
      const municipalityLabel = localMunicipality.replace(/-/g, " ");
      const agentKey =
        expansionAgentKeys[
          (municipalityIndex + townIndex) % expansionAgentKeys.length
        ];

      return [
        {
          title: `Family Home in ${town}`,
          description: `Well-located three-bedroom home with secure yard in ${municipalityLabel}.`,
          price: 890000 + listingSeed * 12000,
          saleType: SaleType.FOR_SALE,
          category: ListingCategory.RESIDENTIAL,
          propertyType: "House",
          bedrooms: 3,
          bathrooms: 2,
          parking: 2,
          erfSize: 550 + listingSeed * 8,
          floorSize: 170,
          addressText: `${20 + listingSeed} Main Road, ${town}`,
          lat: null,
          lng: null,
          images: houseListingImagePaths.slice(0, 4),
          publishedAt: new Date("2026-01-13T09:00:00Z"),
          status: ListingStatus.ACTIVE,
          locationKey: `${town}|${town}`,
          agentKey,
        },
        {
          title: `Vacant Land in ${town}`,
          description: `Level stand with straightforward access in ${municipalityLabel}.`,
          price: 260000 + listingSeed * 7000,
          saleType: SaleType.FOR_SALE,
          category: ListingCategory.LAND,
          propertyType: "Vacant Land/Plot",
          bedrooms: null,
          bathrooms: null,
          parking: null,
          erfSize: 900 + listingSeed * 12,
          floorSize: null,
          addressText: `Plot ${100 + listingSeed}, ${town}`,
          lat: null,
          lng: null,
          images: landListingImagePaths.slice(0, 4),
          publishedAt: new Date("2026-01-15T09:00:00Z"),
          status: ListingStatus.ACTIVE,
          locationKey: `${town}|${town}`,
          agentKey,
        },
      ];
    }),
  );
  listings.push(...expandedTownListings);

  await Promise.all(
    listings.map(async (listing, listingIndex) => {
      const seededImages = getResolvedSeedListingImages(listing, listingIndex);
      return prisma.listing.create({
        data: {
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
          images: seededImages,
          listingImages: {
            create: seededImages.map((url, index) => ({
              url,
              sortOrder: index,
            })),
          },
          featured: listing.featured ?? false,
          publishedAt:
            listing.publishedAt !== undefined
              ? listing.publishedAt
              : listing.status === ListingStatus.ACTIVE
                ? new Date("2026-01-12T09:00:00Z")
                : null,
          status: listing.status,
          locationId: await resolveListingLocationId(listing.locationKey),
          agentId: agentByKey[listing.agentKey].id,
        },
      });
    }),
  );

  const seededSubAreaExamples = Array.from(seededSubAreasByTown.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .slice(0, 2)
    .map(([townKey, subAreas]) => `${townKey} (${subAreas.size})`)
    .join("; ");

  console.log(`Seeded subArea samples: ${seededSubAreaExamples}`);
  const seededSubAreaSummaryByTown = Array.from(seededSubAreasByTown.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([townKey, subAreas]) => `${townKey} -> ${subAreas.size}`)
    .join("; ");
  console.log(
    `Seeded subArea counts by municipality/town: ${seededSubAreaSummaryByTown}`,
  );
  const townsByMunicipality = new Map<string, Set<string>>();
  for (const location of locations) {
    const localMunicipality = location.localMunicipality ?? "unknown";
    if (!townsByMunicipality.has(localMunicipality)) {
      townsByMunicipality.set(localMunicipality, new Set<string>());
    }
    townsByMunicipality.get(localMunicipality)?.add(location.town);
  }
  const townsPerMunicipalitySummary = Array.from(townsByMunicipality.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([localMunicipality, towns]) => `${localMunicipality}: ${towns.size}`)
    .join("; ");
  console.log(`Seeded towns per municipality: ${townsPerMunicipalitySummary}`);

  await prisma.development.createMany({
    data: [
      {
        name: "Ridge View Estate",
        town: "Thohoyandou",
        area: "Maniini",
        description:
          "Serviced stands and starter homes with planned community facilities.",
        priceFrom: 385000,
      },
      {
        name: "Makhado Urban Homes",
        town: "Louis Trichardt (Makhado)",
        area: "Songozwi",
        description:
          "Mixed housing product focused on affordable family homes.",
        priceFrom: 520000,
      },
      {
        name: "Musina Logistics Park",
        town: "Musina",
        area: "Nancefield",
        description:
          "Commercial development for warehousing and light industrial use.",
        priceFrom: null,
      },
      {
        name: "Malamulele East Gardens",
        town: "Malamulele",
        area: "Section E",
        description:
          "Planned residential extension with phased stand releases.",
        priceFrom: 290000,
      },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
