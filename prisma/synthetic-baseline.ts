import {
  ListingCategory,
  ListingStatus,
  LocationScope,
  LocationType,
  PrismaClient,
  SaleType,
} from "@prisma/client";
import { hash } from "bcryptjs";
import { vhembePropertyImageManifest } from "../data/vhembe-property-image-manifest";
import {
  getListingFreshnessState,
  listingFreshnessWindowDays,
} from "../lib/listing-freshness";
import {
  getMunicipalityCode,
  phaseOneVhembeLocations,
  toSlug,
  vhembeDistrict,
} from "../lib/vhembe-locations";

export const syntheticAgentCount = 10;
export const syntheticListingCount = 50;
const prisma = new PrismaClient();
const stripePriceIdBasic =
  (process.env.STRIPE_PRICE_ID_BASIC || "").trim() || "price_placeholder_basic";
const now = new Date();

type SeedLocationInput = {
  key: string;
  province: "Limpopo";
  district: "Vhembe";
  localMunicipality: string;
  town: string;
  area: string;
  baseLat: number;
  baseLng: number;
};

type LocationMetadata = {
  locationType: LocationType;
  locationScope: LocationScope;
  canonicalName: string;
  canonicalSlug: string;
  municipalityCode: string | null;
  districtCode: string;
  sourceLabel: string | null;
  deferredReason: string | null;
  legacySlugs: string[];
  isCanonical: boolean;
  isSelectable: boolean;
  isBrowseLanding: boolean;
  aliases: Array<{ name: string; kind: string }>;
};

type SyntheticAgentInput = {
  key: string;
  name: string;
  email: string;
  phone: string;
  agencyName: string;
};

type ListingTemplate = {
  headline: string;
  descriptionLead: string;
  saleType: SaleType;
  category: ListingCategory;
  propertyType: string;
  bedrooms: number | null;
  bathrooms: number | null;
  parking: number | null;
  erfSize: number | null;
  floorSize: number | null;
  priceBase: number;
  priceStep: number;
};

type FreshnessBucket = "fresh" | "near-threshold" | "stale";

type ListingTiming = {
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
};

export type SyntheticLocationKey = string;

export type SyntheticBaselineLocation = {
  key: SyntheticLocationKey;
  province: string;
  district: string;
  localMunicipality: string;
  town: string;
  area: string;
  subArea: string | null;
  parentKey: SyntheticLocationKey | null;
  metadata: LocationMetadata;
};

export type SyntheticBaselineAgent = SyntheticAgentInput & {
  avatarUrl: string;
};

export type SyntheticBaselineListing = {
  stableKey: string;
  index: number;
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
  featured: boolean;
  publishedAt: Date | null;
  status: ListingStatus;
  createdAt: Date;
  updatedAt: Date;
  agentEmail: string;
  locationKey: SyntheticLocationKey;
};

export type SyntheticBaselineDevelopment = {
  name: string;
  town: string;
  area: string;
  description: string;
  priceFrom: number | null;
};

export type SyntheticBaselineSnapshot = {
  agents: SyntheticBaselineAgent[];
  locations: SyntheticBaselineLocation[];
  listings: SyntheticBaselineListing[];
  developments: SyntheticBaselineDevelopment[];
  subscriptionPlan: {
    tier: string;
    name: string;
    priceCents: number;
    stripePriceId: string;
  };
};

export function getSyntheticLocationKey(input: {
  province: string;
  district: string;
  localMunicipality: string;
  town: string;
  area: string;
  subArea?: string | null;
}) {
  return [
    input.province,
    input.district,
    input.localMunicipality,
    input.town,
    input.area,
    input.subArea ?? "",
  ].join("::");
}

export const seedLocations: SeedLocationInput[] = [
  {
    key: "Thohoyandou|Sibasa",
    province: "Limpopo",
    district: "Vhembe",
    localMunicipality: "Thulamela",
    town: "Thohoyandou",
    area: "Sibasa",
    baseLat: -22.949,
    baseLng: 30.484,
  },
  {
    key: "Thohoyandou|Maniini",
    province: "Limpopo",
    district: "Vhembe",
    localMunicipality: "Thulamela",
    town: "Thohoyandou",
    area: "Maniini",
    baseLat: -22.965,
    baseLng: 30.451,
  },
  {
    key: "Louis Trichardt (Makhado)|Newtown",
    province: "Limpopo",
    district: "Vhembe",
    localMunicipality: "Makhado",
    town: "Louis Trichardt (Makhado)",
    area: "Newtown",
    baseLat: -23.055,
    baseLng: 29.893,
  },
  {
    key: "Louis Trichardt (Makhado)|Songozwi",
    province: "Limpopo",
    district: "Vhembe",
    localMunicipality: "Makhado",
    town: "Louis Trichardt (Makhado)",
    area: "Songozwi",
    baseLat: -23.046,
    baseLng: 29.903,
  },
  {
    key: "Musina|Nancefield",
    province: "Limpopo",
    district: "Vhembe",
    localMunicipality: "Musina",
    town: "Musina",
    area: "Nancefield",
    baseLat: -22.347,
    baseLng: 30.04,
  },
  {
    key: "Malamulele|Section E",
    province: "Limpopo",
    district: "Vhembe",
    localMunicipality: "Collins Chabane",
    town: "Malamulele",
    area: "Section E",
    baseLat: -23.012,
    baseLng: 30.664,
  },
  {
    key: "Dzanani|Dzanani",
    province: "Limpopo",
    district: "Vhembe",
    localMunicipality: "Makhado",
    town: "Dzanani",
    area: "Dzanani",
    baseLat: -22.953,
    baseLng: 30.223,
  },
  {
    key: "Vuwani|Vuwani",
    province: "Limpopo",
    district: "Vhembe",
    localMunicipality: "Collins Chabane",
    town: "Vuwani",
    area: "Vuwani",
    baseLat: -23.11,
    baseLng: 30.308,
  },
  {
    key: "Tshakhuma|Tshakhuma",
    province: "Limpopo",
    district: "Vhembe",
    localMunicipality: "Makhado",
    town: "Tshakhuma",
    area: "Tshakhuma",
    baseLat: -23.021,
    baseLng: 30.154,
  },
  {
    key: "Mukula|Mukula",
    province: "Limpopo",
    district: "Vhembe",
    localMunicipality: "Thulamela",
    town: "Mukula",
    area: "Mukula",
    baseLat: -22.912,
    baseLng: 30.522,
  },
  {
    key: "Tshipise|Tshipise",
    province: "Limpopo",
    district: "Vhembe",
    localMunicipality: "Musina",
    town: "Tshipise",
    area: "Tshipise",
    baseLat: -22.529,
    baseLng: 30.172,
  },
  {
    key: "Mavambe|Mavambe",
    province: "Limpopo",
    district: "Vhembe",
    localMunicipality: "Collins Chabane",
    town: "Mavambe",
    area: "Mavambe",
    baseLat: -22.88,
    baseLng: 30.72,
  },
];

export const subAreasByLocationKey: Record<string, string[]> = {
  "Thohoyandou|Sibasa": ["Sibasa Zone 1", "Sibasa Zone 2", "Sibasa Zone 3"],
  "Thohoyandou|Maniini": [
    "Maniini Extension 1",
    "Maniini Extension 2",
    "Muledane Edge",
  ],
  "Louis Trichardt (Makhado)|Newtown": [
    "Newtown North",
    "Newtown South",
    "Industrial Edge",
  ],
  "Louis Trichardt (Makhado)|Songozwi": [
    "Songozwi Extension 1",
    "Songozwi Extension 2",
    "Songozwi Ridge",
  ],
  "Musina|Nancefield": ["Nancefield West", "Nancefield East", "Border Yard"],
  "Malamulele|Section E": [
    "Section E North",
    "Section E South",
    "Section E Gardens",
  ],
  "Dzanani|Dzanani": ["Dzanani Central", "Madombidzha", "Sinthumule"],
  "Vuwani|Vuwani": ["Vuwani Central", "Makonde", "Mphaila"],
  "Tshakhuma|Tshakhuma": ["Tshakhuma Central", "Miluwani", "Mamburu"],
  "Mukula|Mukula": ["Mukula Central", "Mukula East", "Mukula West"],
  "Tshipise|Tshipise": ["Tshipise Central", "Tshipise East", "Tshipise West"],
  "Mavambe|Mavambe": ["Mavambe Central", "Mavambe East", "Mavambe West"],
};

export const syntheticAgents: SyntheticAgentInput[] = [
  {
    key: "agent-01",
    name: "Anele Mashau",
    email: "anele.mashau@synthetic.vprop.test",
    phone: "+27 87 000 1001",
    agencyName: "Synthetic Realty Lab 01",
  },
  {
    key: "agent-02",
    name: "Lindelwa Netshisaulu",
    email: "lindelwa.netshisaulu@synthetic.vprop.test",
    phone: "+27 87 000 1002",
    agencyName: "Synthetic Realty Lab 02",
  },
  {
    key: "agent-03",
    name: "Pfarelo Mulaudzi",
    email: "pfarelo.mulaudzi@synthetic.vprop.test",
    phone: "+27 87 000 1003",
    agencyName: "Synthetic Realty Lab 03",
  },
  {
    key: "agent-04",
    name: "Tsireledzo Baloyi",
    email: "tsireledzo.baloyi@synthetic.vprop.test",
    phone: "+27 87 000 1004",
    agencyName: "Synthetic Realty Lab 04",
  },
  {
    key: "agent-05",
    name: "Rendani Nemakonde",
    email: "rendani.nemakonde@synthetic.vprop.test",
    phone: "+27 87 000 1005",
    agencyName: "Synthetic Realty Lab 05",
  },
  {
    key: "agent-06",
    name: "Mpho Muthivhi",
    email: "mpho.muthivhi@synthetic.vprop.test",
    phone: "+27 87 000 1006",
    agencyName: "Synthetic Realty Lab 06",
  },
  {
    key: "agent-07",
    name: "Vhonani Ramabulana",
    email: "vhonani.ramabulana@synthetic.vprop.test",
    phone: "+27 87 000 1007",
    agencyName: "Synthetic Realty Lab 07",
  },
  {
    key: "agent-08",
    name: "Dakalo Sigwavhulimu",
    email: "dakalo.sigwavhulimu@synthetic.vprop.test",
    phone: "+27 87 000 1008",
    agencyName: "Synthetic Realty Lab 08",
  },
  {
    key: "agent-09",
    name: "Mulalo Netshipise",
    email: "mulalo.netshipise@synthetic.vprop.test",
    phone: "+27 87 000 1009",
    agencyName: "Synthetic Realty Lab 09",
  },
  {
    key: "agent-10",
    name: "Lufuno Marageni",
    email: "lufuno.marageni@synthetic.vprop.test",
    phone: "+27 87 000 1010",
    agencyName: "Synthetic Realty Lab 10",
  },
];

export const listingTemplates: ListingTemplate[] = [
  {
    headline: "3-bed family house",
    descriptionLead:
      "Roomy layout with a fenced yard, practical kitchen, and straightforward family flow.",
    saleType: SaleType.FOR_SALE,
    category: ListingCategory.RESIDENTIAL,
    propertyType: "House",
    bedrooms: 3,
    bathrooms: 2,
    parking: 2,
    erfSize: 560,
    floorSize: 185,
    priceBase: 820000,
    priceStep: 42000,
  },
  {
    headline: "2-bed townhouse",
    descriptionLead:
      "Low-maintenance unit suited to repeatable browse, listing detail, and enquiry testing.",
    saleType: SaleType.FOR_SALE,
    category: ListingCategory.RESIDENTIAL,
    propertyType: "Townhouse",
    bedrooms: 2,
    bathrooms: 2,
    parking: 1,
    erfSize: 340,
    floorSize: 112,
    priceBase: 710000,
    priceStep: 32000,
  },
  {
    headline: "2-bed rental flat",
    descriptionLead:
      "Compact rental stock with secure parking and a clean open-plan living setup.",
    saleType: SaleType.TO_RENT,
    category: ListingCategory.RESIDENTIAL,
    propertyType: "Apartment/Flat",
    bedrooms: 2,
    bathrooms: 1,
    parking: 1,
    erfSize: null,
    floorSize: 74,
    priceBase: 5200,
    priceStep: 260,
  },
  {
    headline: "1-bed garden cottage",
    descriptionLead:
      "Private small-format rental with a simple layout for local QA and demo use.",
    saleType: SaleType.TO_RENT,
    category: ListingCategory.RESIDENTIAL,
    propertyType: "Garden Cottage",
    bedrooms: 1,
    bathrooms: 1,
    parking: 1,
    erfSize: 220,
    floorSize: 52,
    priceBase: 3900,
    priceStep: 180,
  },
  {
    headline: "vacant residential stand",
    descriptionLead:
      "Level plot with clear road access and enough detail richness for listing review demos.",
    saleType: SaleType.FOR_SALE,
    category: ListingCategory.LAND,
    propertyType: "Vacant Land/Plot",
    bedrooms: null,
    bathrooms: null,
    parking: null,
    erfSize: 900,
    floorSize: null,
    priceBase: 195000,
    priceStep: 14000,
  },
  {
    headline: "smallholding with farmhouse",
    descriptionLead:
      "Synthetic lifestyle-farm stock with a farmhouse, open land, and flexible yard space.",
    saleType: SaleType.FOR_SALE,
    category: ListingCategory.FARM,
    propertyType: "Smallholding",
    bedrooms: 4,
    bathrooms: 2,
    parking: 3,
    erfSize: 12000,
    floorSize: 240,
    priceBase: 1680000,
    priceStep: 92000,
  },
  {
    headline: "retail shopfront",
    descriptionLead:
      "Street-facing commercial stock for storefront visibility and operator demo walkthroughs.",
    saleType: SaleType.FOR_SALE,
    category: ListingCategory.COMMERCIAL,
    propertyType: "Retail",
    bedrooms: null,
    bathrooms: 1,
    parking: 6,
    erfSize: 880,
    floorSize: 290,
    priceBase: 1460000,
    priceStep: 98000,
  },
  {
    headline: "office suite",
    descriptionLead:
      "Fibre-ready workspace with reception potential and repeatable commercial detail content.",
    saleType: SaleType.TO_RENT,
    category: ListingCategory.COMMERCIAL,
    propertyType: "Office",
    bedrooms: null,
    bathrooms: 2,
    parking: 5,
    erfSize: null,
    floorSize: 165,
    priceBase: 14500,
    priceStep: 720,
  },
  {
    headline: "warehouse yard",
    descriptionLead:
      "Logistics-style stock with yard circulation and practical industrial metadata coverage.",
    saleType: SaleType.TO_RENT,
    category: ListingCategory.COMMERCIAL,
    propertyType: "Warehouse",
    bedrooms: null,
    bathrooms: 2,
    parking: 8,
    erfSize: 1800,
    floorSize: 540,
    priceBase: 23800,
    priceStep: 1250,
  },
  {
    headline: "4-bed family home",
    descriptionLead:
      "Higher-value residential stock with fuller metadata for listing cards, details, and freshness cues.",
    saleType: SaleType.FOR_SALE,
    category: ListingCategory.RESIDENTIAL,
    propertyType: "House",
    bedrooms: 4,
    bathrooms: 3,
    parking: 2,
    erfSize: 720,
    floorSize: 252,
    priceBase: 1260000,
    priceStep: 61000,
  },
];

function getDicebearAvatarUrl(seed: string): string {
  return `https://api.dicebear.com/9.x/fun-emoji/svg?seed=${encodeURIComponent(seed)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf&eyes=cute,wink,wink2,stars&mouth=wideSmile,smileTeeth,lilSmile,smileLol`;
}

function subtractDays(date: Date, days: number, hours = 0): Date {
  return new Date(date.getTime() - (days * 24 + hours) * 60 * 60 * 1000);
}

export function getListingStatus(index: number): ListingStatus {
  if (index < 42) {
    return ListingStatus.ACTIVE;
  }
  if (index < 46) {
    return ListingStatus.DRAFT;
  }
  if (index < 48) {
    return ListingStatus.PENDING_REVIEW;
  }
  if (index === 48) {
    return ListingStatus.SOLD;
  }

  return ListingStatus.RENTED;
}

function getFreshnessBucket(index: number): FreshnessBucket | null {
  if (index < 20) {
    return "fresh";
  }
  if (index < 32) {
    return "near-threshold";
  }
  if (index < 42) {
    return "stale";
  }

  return null;
}

export function getTiming(
  index: number,
  status: ListingStatus,
  baseNow = now,
): ListingTiming {
  const freshnessBucket = getFreshnessBucket(index);

  if (freshnessBucket === "fresh") {
    const updatedAt = subtractDays(baseNow, 1 + (index % 6), index % 11);
    const publishedAt = subtractDays(updatedAt, 5 + (index % 4), index % 5);
    const createdAt = subtractDays(publishedAt, 8 + (index % 5), index % 3);

    return { createdAt, updatedAt, publishedAt };
  }

  if (freshnessBucket === "near-threshold") {
    const updatedAt = subtractDays(baseNow, 12 + (index % 3), index % 7);
    const publishedAt = subtractDays(updatedAt, 4 + (index % 5), index % 4);
    const createdAt = subtractDays(publishedAt, 9 + (index % 4), index % 3);

    return { createdAt, updatedAt, publishedAt };
  }

  if (freshnessBucket === "stale") {
    const updatedAt = subtractDays(baseNow, 16 + (index % 10), index % 8);
    const publishedAt = subtractDays(updatedAt, 6 + (index % 5), index % 4);
    const createdAt = subtractDays(publishedAt, 10 + (index % 6), index % 3);

    return { createdAt, updatedAt, publishedAt };
  }

  if (status === ListingStatus.DRAFT) {
    const updatedAt = subtractDays(baseNow, 2 + (index % 5), index % 6);
    const createdAt = subtractDays(updatedAt, 6 + (index % 4), index % 3);

    return { createdAt, updatedAt, publishedAt: null };
  }

  if (status === ListingStatus.PENDING_REVIEW) {
    const updatedAt = subtractDays(baseNow, 1 + (index % 4), index % 5);
    const createdAt = subtractDays(updatedAt, 7 + (index % 4), index % 3);

    return { createdAt, updatedAt, publishedAt: null };
  }

  const updatedAt = subtractDays(baseNow, 1 + (index % 3), index % 4);
  const publishedAt = subtractDays(updatedAt, 18 + (index % 6), index % 3);
  const createdAt = subtractDays(publishedAt, 12 + (index % 5), index % 3);

  return { createdAt, updatedAt, publishedAt };
}

export function getCoordinates(
  location: SeedLocationInput,
  index: number,
): {
  lat: number | null;
  lng: number | null;
} {
  if (index % 5 === 0) {
    return { lat: null, lng: null };
  }

  const offset = ((index % 4) - 1.5) * 0.006;
  return {
    lat: Number((location.baseLat + offset).toFixed(6)),
    lng: Number((location.baseLng - offset).toFixed(6)),
  };
}

type ListingImagePool = {
  primary: string[];
  gallery: string[];
};

const imagePathByFilename = new Map(
  vhembePropertyImageManifest.map((image) => [
    image.filename,
    image.publicPath,
  ]),
);

function resolveImagePath(filename: string): string {
  const imagePath = imagePathByFilename.get(filename);
  if (!imagePath) {
    throw new Error(`Manifest image missing from seed pool: ${filename}`);
  }

  return imagePath;
}

function getListingImagePool(
  template: ListingTemplate,
  location: SeedLocationInput,
): ListingImagePool {
  if (template.category === ListingCategory.LAND) {
    return {
      primary: [
        "vhembe-land-01.jpg",
        "vhembe-land-02.jpg",
        "vhembe-land-03.jpg",
      ],
      gallery: [
        "vhembe-land-01.jpg",
        "vhembe-land-02.jpg",
        "vhembe-land-03.jpg",
      ],
    };
  }

  if (template.category === ListingCategory.FARM) {
    return {
      primary: ["vhembe-land-05.jpg", "vhembe-land-04.jpg"],
      gallery: [
        "vhembe-land-05.jpg",
        "vhembe-land-04.jpg",
        "vhembe-land-01.jpg",
      ],
    };
  }

  if (template.category === ListingCategory.COMMERCIAL) {
    if (template.propertyType === "Warehouse") {
      return {
        primary: ["vhembe-industrial-01.jpg", "vhembe-industrial-02.jpg"],
        gallery: [
          "vhembe-industrial-01.jpg",
          "vhembe-industrial-02.jpg",
          "vhembe-commercial-05.jpg",
        ],
      };
    }

    if (template.propertyType === "Office") {
      return {
        primary: [
          "vhembe-commercial-01.jpg",
          "vhembe-commercial-04.jpg",
          "vhembe-commercial-05.jpg",
        ],
        gallery: [
          "vhembe-commercial-01.jpg",
          "vhembe-commercial-04.jpg",
          "vhembe-commercial-05.jpg",
        ],
      };
    }

    return {
      primary: [
        "vhembe-commercial-01.jpg",
        "vhembe-commercial-04.jpg",
        "vhembe-commercial-05.jpg",
        "vhembe-industrial-01.jpg",
      ],
      gallery: [
        "vhembe-commercial-01.jpg",
        "vhembe-commercial-04.jpg",
        "vhembe-commercial-05.jpg",
        "vhembe-industrial-01.jpg",
      ],
    };
  }

  if (template.propertyType === "Townhouse") {
    const vuwaniTownhousePool =
      location.town === "Vuwani"
        ? [
            "vhembe-townhouse-01.jpg",
            "vhembe-townhouse-02.jpg",
            "vhembe-residential-09.jpg",
            "vhembe-townhouse-03.jpg",
          ]
        : [
            "vhembe-townhouse-01.jpg",
            "vhembe-townhouse-02.jpg",
            "vhembe-townhouse-03.jpg",
            "vhembe-residential-02.jpg",
          ];

    return {
      primary: vuwaniTownhousePool,
      gallery: vuwaniTownhousePool,
    };
  }

  if (template.propertyType === "Apartment/Flat") {
    return {
      primary: [
        "vhembe-townhouse-01.jpg",
        "vhembe-townhouse-02.jpg",
        "vhembe-townhouse-03.jpg",
        "vhembe-residential-02.jpg",
        "vhembe-residential-04.jpg",
        "vhembe-residential-09.jpg",
      ],
      gallery: [
        "vhembe-townhouse-01.jpg",
        "vhembe-townhouse-02.jpg",
        "vhembe-townhouse-03.jpg",
        "vhembe-residential-02.jpg",
        "vhembe-residential-04.jpg",
        "vhembe-residential-09.jpg",
      ],
    };
  }

  if (template.propertyType === "Garden Cottage") {
    return {
      primary: [
        "vhembe-residential-01.jpg",
        "vhembe-residential-03.jpg",
        "vhembe-residential-06.jpg",
        "vhembe-residential-07.jpg",
        "vhembe-residential-08.jpg",
        "vhembe-residential-10.jpg",
        "vhembe-residential-12.jpg",
      ],
      gallery: [
        "vhembe-residential-01.jpg",
        "vhembe-residential-03.jpg",
        "vhembe-residential-06.jpg",
        "vhembe-residential-07.jpg",
        "vhembe-residential-08.jpg",
        "vhembe-residential-10.jpg",
        "vhembe-residential-12.jpg",
      ],
    };
  }

  if (location.town === "Vuwani") {
    return {
      primary: [
        "vhembe-residential-09.jpg",
        "vhembe-residential-10.jpg",
        "vhembe-residential-07.jpg",
      ],
      gallery: [
        "vhembe-residential-10.jpg",
        "vhembe-residential-09.jpg",
        "vhembe-residential-07.jpg",
      ],
    };
  }

  return {
    primary: [
      "vhembe-residential-01.jpg",
      "vhembe-residential-02.jpg",
      "vhembe-residential-03.jpg",
      "vhembe-residential-04.jpg",
      "vhembe-residential-05.jpg",
      "vhembe-residential-06.jpg",
      "vhembe-residential-07.jpg",
      "vhembe-residential-08.jpg",
      "vhembe-residential-09.jpg",
      "vhembe-residential-10.jpg",
      "vhembe-residential-12.jpg",
    ],
    gallery: [
      "vhembe-residential-01.jpg",
      "vhembe-residential-02.jpg",
      "vhembe-residential-03.jpg",
      "vhembe-residential-04.jpg",
      "vhembe-residential-05.jpg",
      "vhembe-residential-06.jpg",
      "vhembe-residential-07.jpg",
      "vhembe-residential-08.jpg",
      "vhembe-residential-09.jpg",
      "vhembe-residential-10.jpg",
      "vhembe-residential-12.jpg",
    ],
  };
}

function getPrimaryStartIndex(
  template: ListingTemplate,
  index: number,
): number {
  if (
    template.category === ListingCategory.COMMERCIAL ||
    template.category === ListingCategory.FARM
  ) {
    return Math.floor(index / listingTemplates.length);
  }

  return index;
}

export function getListingImagePaths(
  template: ListingTemplate,
  location: SeedLocationInput,
  index: number,
): string[] {
  const imagePool = getListingImagePool(template, location);
  if (imagePool.gallery.length < 3) {
    throw new Error(
      `Expected at least three compatible images for ${template.propertyType}`,
    );
  }

  const primaryIndex =
    getPrimaryStartIndex(template, index) % imagePool.primary.length;
  const primaryFilename = imagePool.primary[primaryIndex];
  const galleryPool =
    template.propertyType === "Retail" &&
    primaryFilename !== "vhembe-commercial-05.jpg"
      ? imagePool.gallery.filter(
          (filename) => filename !== "vhembe-commercial-05.jpg",
        )
      : imagePool.gallery;
  const galleryFilenames = [primaryFilename];
  let galleryIndex = index % galleryPool.length;

  while (galleryFilenames.length < 3) {
    const galleryFilename = galleryPool[galleryIndex % galleryPool.length];
    if (!galleryFilenames.includes(galleryFilename)) {
      galleryFilenames.push(galleryFilename);
    }
    galleryIndex += 1;
  }

  return galleryFilenames.map(resolveImagePath);
}

export function getPrice(template: ListingTemplate, index: number): number {
  const cycle = Math.floor(index / listingTemplates.length);
  return template.priceBase + cycle * template.priceStep + (index % 5) * 900;
}

export function buildDescription(
  template: ListingTemplate,
  location: SeedLocationInput,
  status: ListingStatus,
): string {
  const statusLine =
    status === ListingStatus.ACTIVE
      ? "Seeded as a live marketplace listing."
      : status === ListingStatus.DRAFT
        ? "Seeded as a draft listing for submission/edit workflow checks."
        : status === ListingStatus.PENDING_REVIEW
          ? "Seeded as a pending-review listing for admin moderation checks."
          : `Seeded with ${status.toLowerCase()} status for workflow coverage.`;

  return [
    "Synthetic demo listing for local QA only. Not a real property.",
    template.descriptionLead,
    `Location context: ${location.area}, ${location.town}, Limpopo/Vhembe.`,
    statusLine,
  ].join(" ");
}

function defaultLocationType(location: {
  town: string;
  area: string;
  subArea?: string | null;
}): LocationType {
  if (location.subArea) {
    return LocationType.SUB_AREA;
  }

  if (location.town === "Louis Trichardt (Makhado)") {
    return LocationType.FORMAL_TOWN;
  }

  if (["Dzanani", "Musina"].includes(location.town)) {
    return LocationType.FORMAL_TOWN;
  }

  if (location.town === "Tshipise") {
    return LocationType.TOURISM_NODE;
  }

  if (["Malamulele", "Vuwani", "Tshakhuma"].includes(location.town)) {
    return LocationType.MARKET_NODE;
  }

  if (["Nancefield", "Section E"].includes(location.area)) {
    return LocationType.TOWNSHIP;
  }

  if (["Mukula", "Mavambe"].includes(location.town)) {
    return LocationType.VILLAGE;
  }

  if (["Newtown", "Songozwi", "Maniini", "Sibasa"].includes(location.area)) {
    return LocationType.SUBURB;
  }

  return LocationType.LOCALITY;
}

export function getLocationMetadata(location: {
  localMunicipality: string;
  town: string;
  area: string;
  subArea?: string | null;
}): LocationMetadata {
  const phaseOneLocation = phaseOneVhembeLocations.find(
    (entry) =>
      entry.municipality === location.localMunicipality &&
      entry.town === location.town &&
      entry.area === location.area &&
      !location.subArea,
  );
  const canonicalName =
    location.subArea ||
    phaseOneLocation?.area ||
    location.area ||
    location.town;
  const isMakondeDeferred = location.subArea === "Makonde";

  return {
    locationType: phaseOneLocation?.type ?? defaultLocationType(location),
    locationScope: phaseOneLocation?.scope ?? LocationScope.PRODUCT_DEFINED,
    canonicalName,
    canonicalSlug: toSlug(canonicalName),
    municipalityCode: getMunicipalityCode(location.localMunicipality),
    districtCode: vhembeDistrict.districtCode,
    sourceLabel:
      phaseOneLocation?.sourceLabel ??
      (location.town === "Vuwani"
        ? "Collins Chabane Municipality IDP 2025/26"
        : "Synthetic seed location"),
    deferredReason:
      phaseOneLocation?.deferredReason ??
      (isMakondeDeferred
        ? "Makonde relocation remains deferred pending stronger source validation."
        : null),
    legacySlugs: phaseOneLocation?.legacySlugs ?? [],
    isCanonical: true,
    isSelectable: true,
    isBrowseLanding: phaseOneLocation?.isBrowseLanding ?? true,
    aliases: phaseOneLocation?.aliases ?? [],
  };
}

async function seedLocationAliases(
  locationId: string,
  aliases: Array<{ name: string; kind: string }>,
): Promise<void> {
  for (const alias of aliases) {
    await prisma.locationAlias.upsert({
      where: {
        locationId_slug_kind: {
          locationId,
          slug: toSlug(alias.name),
          kind: alias.kind,
        },
      },
      update: {
        name: alias.name,
      },
      create: {
        locationId,
        name: alias.name,
        slug: toSlug(alias.name),
        kind: alias.kind,
      },
    });
  }
}

async function seedCanonicalLocations(): Promise<void> {
  for (const location of phaseOneVhembeLocations) {
    const metadata = getLocationMetadata({
      localMunicipality: location.municipality,
      town: location.town,
      area: location.area,
      subArea: location.subArea,
    });
    const data = {
      province: vhembeDistrict.province,
      district: vhembeDistrict.district,
      localMunicipality: location.municipality,
      town: location.town,
      area: location.area,
      subArea: location.subArea ?? null,
      locationType: metadata.locationType,
      locationScope: metadata.locationScope,
      canonicalName: metadata.canonicalName,
      canonicalSlug: metadata.canonicalSlug,
      municipalityCode: metadata.municipalityCode,
      districtCode: metadata.districtCode,
      sourceLabel: metadata.sourceLabel,
      deferredReason: metadata.deferredReason,
      legacySlugs: metadata.legacySlugs,
      isCanonical: metadata.isCanonical,
      isSelectable: metadata.isSelectable,
      isBrowseLanding: metadata.isBrowseLanding,
    };

    const existingLocation = await prisma.location.findFirst({
      where: {
        province: data.province,
        district: data.district,
        localMunicipality: data.localMunicipality,
        town: data.town,
        area: data.area,
        subArea: data.subArea,
      },
      select: {
        id: true,
      },
    });

    const locationId = existingLocation
      ? (
          await prisma.location.update({
            where: {
              id: existingLocation.id,
            },
            data,
            select: {
              id: true,
            },
          })
        ).id
      : (
          await prisma.location.create({
            data,
            select: {
              id: true,
            },
          })
        ).id;

    await seedLocationAliases(locationId, metadata.aliases);
  }
}

async function seedBaseLocations(): Promise<Map<string, string>> {
  const locationIdByKey = new Map<string, string>();

  for (const location of seedLocations) {
    const metadata = getLocationMetadata(location);
    const existingLocation = await prisma.location.findFirst({
      where: {
        province: location.province,
        district: location.district,
        localMunicipality: location.localMunicipality,
        town: location.town,
        area: location.area,
        subArea: null,
      },
      select: {
        id: true,
      },
    });

    if (existingLocation) {
      await prisma.location.update({
        where: {
          id: existingLocation.id,
        },
        data: {
          locationType: metadata.locationType,
          locationScope: metadata.locationScope,
          canonicalName: metadata.canonicalName,
          canonicalSlug: metadata.canonicalSlug,
          municipalityCode: metadata.municipalityCode,
          districtCode: metadata.districtCode,
          sourceLabel: metadata.sourceLabel,
          deferredReason: metadata.deferredReason,
          legacySlugs: metadata.legacySlugs,
          isCanonical: metadata.isCanonical,
          isSelectable: metadata.isSelectable,
          isBrowseLanding: metadata.isBrowseLanding,
        },
      });
      await seedLocationAliases(existingLocation.id, metadata.aliases);
      locationIdByKey.set(location.key, existingLocation.id);
      continue;
    }

    const createdLocation = await prisma.location.create({
      data: {
        province: location.province,
        district: location.district,
        localMunicipality: location.localMunicipality,
        town: location.town,
        area: location.area,
        subArea: null,
        locationType: metadata.locationType,
        locationScope: metadata.locationScope,
        canonicalName: metadata.canonicalName,
        canonicalSlug: metadata.canonicalSlug,
        municipalityCode: metadata.municipalityCode,
        districtCode: metadata.districtCode,
        sourceLabel: metadata.sourceLabel,
        deferredReason: metadata.deferredReason,
        legacySlugs: metadata.legacySlugs,
        isCanonical: metadata.isCanonical,
        isSelectable: metadata.isSelectable,
        isBrowseLanding: metadata.isBrowseLanding,
      },
      select: {
        id: true,
      },
    });
    await seedLocationAliases(createdLocation.id, metadata.aliases);
    locationIdByKey.set(location.key, createdLocation.id);
  }

  return locationIdByKey;
}

async function getOrCreateSubAreaLocationId(
  location: SeedLocationInput,
  subArea: string,
  parentId: string,
): Promise<string> {
  const metadata = getLocationMetadata({
    localMunicipality: location.localMunicipality,
    town: location.town,
    area: location.area,
    subArea,
  });
  const existingLocation = await prisma.location.findFirst({
    where: {
      province: location.province,
      district: location.district,
      localMunicipality: location.localMunicipality,
      town: location.town,
      area: location.area,
      subArea,
    },
    select: {
      id: true,
    },
  });

  if (existingLocation) {
    await prisma.location.update({
      where: {
        id: existingLocation.id,
      },
      data: {
        locationType: metadata.locationType,
        locationScope: metadata.locationScope,
        canonicalName: metadata.canonicalName,
        canonicalSlug: metadata.canonicalSlug,
        municipalityCode: metadata.municipalityCode,
        districtCode: metadata.districtCode,
        sourceLabel: metadata.sourceLabel,
        deferredReason: metadata.deferredReason,
        legacySlugs: metadata.legacySlugs,
        isCanonical: metadata.isCanonical,
        isSelectable: metadata.isSelectable,
        isBrowseLanding: metadata.isBrowseLanding,
        parentId,
      },
    });
    await seedLocationAliases(existingLocation.id, metadata.aliases);
    return existingLocation.id;
  }

  const createdLocation = await prisma.location.create({
    data: {
      province: location.province,
      district: location.district,
      localMunicipality: location.localMunicipality,
      town: location.town,
      area: location.area,
      subArea,
      locationType: metadata.locationType,
      locationScope: metadata.locationScope,
      canonicalName: metadata.canonicalName,
      canonicalSlug: metadata.canonicalSlug,
      municipalityCode: metadata.municipalityCode,
      districtCode: metadata.districtCode,
      sourceLabel: metadata.sourceLabel,
      deferredReason: metadata.deferredReason,
      legacySlugs: metadata.legacySlugs,
      isCanonical: metadata.isCanonical,
      isSelectable: metadata.isSelectable,
      isBrowseLanding: metadata.isBrowseLanding,
      parentId,
    },
    select: {
      id: true,
    },
  });
  await seedLocationAliases(createdLocation.id, metadata.aliases);

  return createdLocation.id;
}

export function buildSyntheticBaselineSnapshot(
  baseNow = now,
): SyntheticBaselineSnapshot {
  const locations: SyntheticBaselineLocation[] = [];
  const locationKeySet = new Set<string>();

  const pushLocation = (location: SyntheticBaselineLocation) => {
    if (locationKeySet.has(location.key)) {
      return;
    }

    locationKeySet.add(location.key);
    locations.push(location);
  };

  for (const location of phaseOneVhembeLocations) {
    const metadata = getLocationMetadata({
      localMunicipality: location.municipality,
      town: location.town,
      area: location.area,
      subArea: location.subArea,
    });
    pushLocation({
      key: getSyntheticLocationKey({
        province: vhembeDistrict.province,
        district: vhembeDistrict.district,
        localMunicipality: location.municipality,
        town: location.town,
        area: location.area,
        subArea: location.subArea ?? null,
      }),
      province: vhembeDistrict.province,
      district: vhembeDistrict.district,
      localMunicipality: location.municipality,
      town: location.town,
      area: location.area,
      subArea: location.subArea ?? null,
      parentKey: null,
      metadata,
    });
  }

  for (const location of seedLocations) {
    const metadata = getLocationMetadata(location);
    const parentKey = getSyntheticLocationKey({
      province: location.province,
      district: location.district,
      localMunicipality: location.localMunicipality,
      town: location.town,
      area: location.area,
    });
    pushLocation({
      key: parentKey,
      province: location.province,
      district: location.district,
      localMunicipality: location.localMunicipality,
      town: location.town,
      area: location.area,
      subArea: null,
      parentKey: null,
      metadata,
    });
  }

  const agents = syntheticAgents.map((agent) => ({
    ...agent,
    avatarUrl: getDicebearAvatarUrl(agent.key),
  }));

  const listings: SyntheticBaselineListing[] = [];

  for (let index = 0; index < syntheticListingCount; index += 1) {
    const status = getListingStatus(index);
    const template =
      status === ListingStatus.SOLD
        ? listingTemplates.filter(
            (entry) => entry.saleType === SaleType.FOR_SALE,
          )[index % 6]
        : status === ListingStatus.RENTED
          ? listingTemplates.filter(
              (entry) => entry.saleType === SaleType.TO_RENT,
            )[index % 4]
          : listingTemplates[index % listingTemplates.length];
    const location = seedLocations[index % seedLocations.length];
    const subAreas = subAreasByLocationKey[location.key] ?? [];
    const subArea =
      subAreas.length > 0 ? subAreas[index % subAreas.length] : null;
    if (subArea) {
      pushLocation({
        key: getSyntheticLocationKey({
          province: location.province,
          district: location.district,
          localMunicipality: location.localMunicipality,
          town: location.town,
          area: location.area,
          subArea,
        }),
        province: location.province,
        district: location.district,
        localMunicipality: location.localMunicipality,
        town: location.town,
        area: location.area,
        subArea,
        parentKey: getSyntheticLocationKey({
          province: location.province,
          district: location.district,
          localMunicipality: location.localMunicipality,
          town: location.town,
          area: location.area,
        }),
        metadata: getLocationMetadata({
          localMunicipality: location.localMunicipality,
          town: location.town,
          area: location.area,
          subArea,
        }),
      });
    }
    const timing = getTiming(index, status, baseNow);
    const coordinates = getCoordinates(location, index);
    const imagePaths = getListingImagePaths(template, location, index);
    const agentEmail = syntheticAgents[index % syntheticAgents.length].email;

    listings.push({
      stableKey: `${12 + index} ${location.area} Demo Street, ${location.town}`,
      index,
      title: `Synthetic Demo: ${template.headline} in ${location.area}`,
      description: buildDescription(template, location, status),
      price: getPrice(template, index),
      saleType:
        status === ListingStatus.RENTED
          ? SaleType.TO_RENT
          : status === ListingStatus.SOLD
            ? SaleType.FOR_SALE
            : template.saleType,
      category: template.category,
      propertyType: template.propertyType,
      bedrooms: template.bedrooms,
      bathrooms: template.bathrooms,
      parking: template.parking,
      erfSize:
        template.erfSize === null ? null : template.erfSize + (index % 4) * 35,
      floorSize:
        template.floorSize === null
          ? null
          : template.floorSize + (index % 4) * 6,
      addressText: `${12 + index} ${location.area} Demo Street, ${location.town}`,
      lat: coordinates.lat,
      lng: coordinates.lng,
      images: imagePaths,
      featured: status === ListingStatus.ACTIVE && index % 7 === 0,
      publishedAt: timing.publishedAt,
      status,
      createdAt: timing.createdAt,
      updatedAt: timing.updatedAt,
      agentEmail,
      locationKey: getSyntheticLocationKey({
        province: location.province,
        district: location.district,
        localMunicipality: location.localMunicipality,
        town: location.town,
        area: location.area,
        subArea,
      }),
    });
  }

  return {
    agents,
    locations,
    listings,
    developments: [
      {
        name: "Synthetic Demo Ridge View",
        town: "Thohoyandou",
        area: "Maniini",
        description:
          "Synthetic development record for local QA only. Not a real development.",
        priceFrom: 385000,
      },
      {
        name: "Synthetic Demo Songozwi Village",
        town: "Louis Trichardt (Makhado)",
        area: "Songozwi",
        description:
          "Synthetic development record for local QA only. Not a real development.",
        priceFrom: 520000,
      },
      {
        name: "Synthetic Demo Border Park",
        town: "Musina",
        area: "Nancefield",
        description:
          "Synthetic development record for local QA only. Not a real development.",
        priceFrom: null,
      },
      {
        name: "Synthetic Demo East Gardens",
        town: "Malamulele",
        area: "Section E",
        description:
          "Synthetic development record for local QA only. Not a real development.",
        priceFrom: 290000,
      },
    ],
    subscriptionPlan: {
      tier: "BASIC",
      name: "Basic",
      priceCents: 9900,
      stripePriceId: stripePriceIdBasic,
    },
  };
}

export async function runDestructiveSeed() {
  await prisma.paymentEvent.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.subscriptionPlan.deleteMany();
  await prisma.agentSession.deleteMany();
  await prisma.agentUser.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.listingImage.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.development.deleteMany();
  await prisma.agent.deleteMany();
  await prisma.locationAlias.deleteMany();
  await prisma.location.deleteMany();

  await seedCanonicalLocations();
  const baseLocationIds = await seedBaseLocations();

  const createdAgents = new Map<string, { id: string; email: string }>();
  for (const agent of syntheticAgents) {
    const createdAgent = await prisma.agent.create({
      data: {
        name: agent.name,
        phone: agent.phone,
        email: agent.email,
        agencyName: agent.agencyName,
        avatarUrl: getDicebearAvatarUrl(agent.key),
        ppraVerifiedAt: now,
      },
      select: {
        id: true,
        email: true,
      },
    });

    createdAgents.set(agent.key, createdAgent);
  }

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
  const primarySyntheticAgent = syntheticAgents[0];
  const primarySyntheticAgentId = createdAgents.get(
    primarySyntheticAgent.key,
  )?.id;

  if (
    primarySyntheticAgentId &&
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
        agentId: primarySyntheticAgentId,
      },
    });
  }

  for (let index = 0; index < syntheticListingCount; index += 1) {
    const status = getListingStatus(index);
    const template =
      status === ListingStatus.SOLD
        ? listingTemplates.filter(
            (entry) => entry.saleType === SaleType.FOR_SALE,
          )[index % 6]
        : status === ListingStatus.RENTED
          ? listingTemplates.filter(
              (entry) => entry.saleType === SaleType.TO_RENT,
            )[index % 4]
          : listingTemplates[index % listingTemplates.length];
    const location = seedLocations[index % seedLocations.length];
    const subAreas = subAreasByLocationKey[location.key] ?? [];
    const subArea =
      subAreas.length > 0 ? subAreas[index % subAreas.length] : null;
    const baseLocationId = baseLocationIds.get(location.key) as string;
    const locationId = subArea
      ? await getOrCreateSubAreaLocationId(location, subArea, baseLocationId)
      : baseLocationId;
    const timing = getTiming(index, status);
    const agent = createdAgents.get(
      syntheticAgents[index % syntheticAgents.length].key,
    );

    if (!agent) {
      throw new Error(`Synthetic agent missing for listing index ${index}`);
    }

    const coordinates = getCoordinates(location, index);
    const imagePaths = getListingImagePaths(template, location, index);
    const listing = await prisma.listing.create({
      data: {
        title: `Synthetic Demo: ${template.headline} in ${location.area}`,
        description: buildDescription(template, location, status),
        price: getPrice(template, index),
        saleType:
          status === ListingStatus.RENTED
            ? SaleType.TO_RENT
            : status === ListingStatus.SOLD
              ? SaleType.FOR_SALE
              : template.saleType,
        category: template.category,
        propertyType: template.propertyType,
        bedrooms: template.bedrooms,
        bathrooms: template.bathrooms,
        parking: template.parking,
        erfSize:
          template.erfSize === null
            ? null
            : template.erfSize + (index % 4) * 35,
        floorSize:
          template.floorSize === null
            ? null
            : template.floorSize + (index % 4) * 6,
        addressText: `${12 + index} ${location.area} Demo Street, ${location.town}`,
        lat: coordinates.lat,
        lng: coordinates.lng,
        images: imagePaths,
        listingImages: {
          create: imagePaths.map((url, imageIndex) => ({
            url,
            sortOrder: imageIndex,
          })),
        },
        featured: status === ListingStatus.ACTIVE && index % 7 === 0,
        publishedAt: timing.publishedAt,
        status,
        locationId,
        agentId: agent.id,
      },
      select: {
        id: true,
      },
    });

    await prisma.$executeRaw`
      UPDATE "Listing"
      SET "createdAt" = ${timing.createdAt},
          "updatedAt" = ${timing.updatedAt}
      WHERE "id" = ${listing.id}
    `;
  }

  await prisma.development.createMany({
    data: [
      {
        name: "Synthetic Demo Ridge View",
        town: "Thohoyandou",
        area: "Maniini",
        description:
          "Synthetic development record for local QA only. Not a real development.",
        priceFrom: 385000,
      },
      {
        name: "Synthetic Demo Songozwi Village",
        town: "Louis Trichardt (Makhado)",
        area: "Songozwi",
        description:
          "Synthetic development record for local QA only. Not a real development.",
        priceFrom: 520000,
      },
      {
        name: "Synthetic Demo Border Park",
        town: "Musina",
        area: "Nancefield",
        description:
          "Synthetic development record for local QA only. Not a real development.",
        priceFrom: null,
      },
      {
        name: "Synthetic Demo East Gardens",
        town: "Malamulele",
        area: "Section E",
        description:
          "Synthetic development record for local QA only. Not a real development.",
        priceFrom: 290000,
      },
    ],
  });

  const [agentCount, listingRows, locationCount] = await Promise.all([
    prisma.agent.count(),
    prisma.listing.findMany({
      select: {
        status: true,
        publishedAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    }),
    prisma.location.count(),
  ]);

  if (agentCount !== syntheticAgentCount) {
    throw new Error(
      `Expected ${syntheticAgentCount} synthetic agents, got ${agentCount}.`,
    );
  }

  if (listingRows.length !== syntheticListingCount) {
    throw new Error(
      `Expected ${syntheticListingCount} synthetic listings, got ${listingRows.length}.`,
    );
  }

  const statusCounts = listingRows.reduce<Record<string, number>>(
    (accumulator, listing) => {
      accumulator[listing.status] = (accumulator[listing.status] ?? 0) + 1;
      return accumulator;
    },
    {},
  );

  const activeFreshnessSummary = listingRows.reduce<{
    fresh: number;
    nearThreshold: number;
    stale: number;
  }>(
    (accumulator, listing) => {
      if (!listing.publishedAt || listing.status !== ListingStatus.ACTIVE) {
        return accumulator;
      }

      const freshness = getListingFreshnessState({
        updatedAt: listing.updatedAt,
        publishedAt: listing.publishedAt,
        now,
      });
      const ageDays = Math.floor(
        (now.getTime() - freshness.lastConfirmedAt.getTime()) /
          (24 * 60 * 60 * 1000),
      );

      if (freshness.isStale) {
        accumulator.stale += 1;
      } else if (ageDays >= listingFreshnessWindowDays - 2) {
        accumulator.nearThreshold += 1;
      } else {
        accumulator.fresh += 1;
      }

      return accumulator;
    },
    {
      fresh: 0,
      nearThreshold: 0,
      stale: 0,
    },
  );

  console.log(
    JSON.stringify(
      {
        seededAgents: agentCount,
        seededListings: listingRows.length,
        seededLocations: locationCount,
        statusCounts,
        activeFreshnessSummary,
      },
      null,
      2,
    ),
  );
}

export async function runDestructiveSeedCli() {
  try {
    await runDestructiveSeed();
  } finally {
    await prisma.$disconnect();
  }
}
