import {
  ListingCategory,
  LocationScope,
  LocationType,
  ListingStatus,
  type Listing,
  type Location,
  type Agent,
  SaleType,
} from "@prisma/client";
import { getImageUrls } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  getMunicipalityCode,
  toSlug,
  vhembeDistrict,
} from "@/lib/vhembe-locations";

type FieldErrors = Record<string, string>;

export type AdminListingActionState = {
  ok: boolean;
  message?: string;
  error?: string;
  fieldErrors: FieldErrors;
};

export const initialAdminListingActionState: AdminListingActionState = {
  ok: false,
  fieldErrors: {},
};

export type AdminListingFormValues = {
  title: string;
  description: string;
  price: string;
  saleType: SaleType;
  category: ListingCategory;
  propertyType: string;
  bedrooms: string;
  bathrooms: string;
  parking: string;
  erfSize: string;
  floorSize: string;
  addressText: string;
  images: string;
  lat: string;
  lng: string;
  featured: boolean;
  publishedAt: string;
  status: ListingStatus;
  province: string;
  district: string;
  localMunicipality: string;
  town: string;
  area: string;
  subArea: string;
  agentName: string;
  agentPhone: string;
  agentEmail: string;
  agencyName: string;
  avatarUrl: string;
  agentPpraVerified: boolean;
};

type AdminListingInput = {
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
  images: string[];
  lat: number | null;
  lng: number | null;
  featured: boolean;
  publishedAt: Date | null;
  status: ListingStatus;
  province: string;
  district: string;
  localMunicipality: string;
  town: string;
  area: string;
  subArea: string;
  agentName: string;
  agentPhone: string;
  agentEmail: string;
  agencyName: string;
  avatarUrl: string | null;
  agentPpraVerified: boolean;
};

const saleTypeValues = Object.values(SaleType);
const listingCategoryValues = Object.values(ListingCategory);
const listingStatusValues = Object.values(ListingStatus);

export const emptyAdminListingFormValues: AdminListingFormValues = {
  title: "",
  description: "",
  price: "",
  saleType: SaleType.FOR_SALE,
  category: ListingCategory.RESIDENTIAL,
  propertyType: "",
  bedrooms: "",
  bathrooms: "",
  parking: "",
  erfSize: "",
  floorSize: "",
  addressText: "",
  images: "",
  lat: "",
  lng: "",
  featured: false,
  publishedAt: "",
  status: ListingStatus.ACTIVE,
  province: "Limpopo",
  district: "Vhembe",
  localMunicipality: "",
  town: "",
  area: "",
  subArea: "",
  agentName: "",
  agentPhone: "",
  agentEmail: "",
  agencyName: "",
  avatarUrl: "",
  agentPpraVerified: false,
};

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function readCheckbox(formData: FormData, key: string): boolean {
  return formData.get(key) === "on";
}

function validateRequiredString(
  value: string,
  key: string,
  minLength: number,
  maxLength: number,
  fieldErrors: FieldErrors,
): string {
  if (value.length < minLength || value.length > maxLength) {
    fieldErrors[key] =
      `Must be between ${minLength} and ${maxLength} characters.`;
  }

  return value;
}

function validateOptionalInteger(
  value: string,
  key: string,
  min: number,
  max: number,
  fieldErrors: FieldErrors,
): number | null {
  if (!value) {
    return null;
  }

  const parsedValue = Number.parseInt(value, 10);
  if (Number.isNaN(parsedValue) || !Number.isInteger(parsedValue)) {
    fieldErrors[key] = "Must be a whole number.";
    return null;
  }

  if (parsedValue < min || parsedValue > max) {
    fieldErrors[key] = `Must be between ${min} and ${max}.`;
    return null;
  }

  return parsedValue;
}

function validateRequiredInteger(
  value: string,
  key: string,
  min: number,
  max: number,
  fieldErrors: FieldErrors,
): number {
  const parsedValue = Number.parseInt(value, 10);
  if (Number.isNaN(parsedValue) || !Number.isInteger(parsedValue)) {
    fieldErrors[key] = "Must be a whole number.";
    return 0;
  }

  if (parsedValue < min || parsedValue > max) {
    fieldErrors[key] = `Must be between ${min} and ${max}.`;
  }

  return parsedValue;
}

function validateOptionalFloat(
  value: string,
  key: string,
  min: number,
  max: number,
  fieldErrors: FieldErrors,
): number | null {
  if (!value) {
    return null;
  }

  const parsedValue = Number.parseFloat(value);
  if (Number.isNaN(parsedValue)) {
    fieldErrors[key] = "Must be a number.";
    return null;
  }

  if (parsedValue < min || parsedValue > max) {
    fieldErrors[key] = `Must be between ${min} and ${max}.`;
    return null;
  }

  return parsedValue;
}

function validateEnum<T extends string>(
  value: string,
  values: readonly T[],
  key: string,
  fieldErrors: FieldErrors,
): T {
  if (values.includes(value as T)) {
    return value as T;
  }

  fieldErrors[key] = "Invalid value.";
  return values[0];
}

function validateEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validatePhone(value: string): boolean {
  return /^[0-9+()\-\s.]{7,20}$/.test(value);
}

function parseImageValues(
  imagesInput: string,
  fieldErrors: FieldErrors,
): string[] {
  if (!imagesInput) {
    return [];
  }

  const images = imagesInput
    .split(/[,\n]/)
    .map((image) => image.trim())
    .filter(Boolean);

  if (images.length > 20) {
    fieldErrors.images = "Use up to 20 image URLs.";
  }

  const tooLongImage = images.find((image) => image.length > 300);
  if (tooLongImage) {
    fieldErrors.images = "Each image URL must be 300 characters or fewer.";
  }

  return images;
}

function parsePublishedAt(
  value: string,
  fieldErrors: FieldErrors,
): Date | null {
  if (!value) {
    return null;
  }

  if (value.length > 40) {
    fieldErrors.publishedAt = "Publish date is invalid.";
    return null;
  }

  const dateValue = new Date(value);
  if (Number.isNaN(dateValue.getTime())) {
    fieldErrors.publishedAt = "Publish date is invalid.";
    return null;
  }

  return dateValue;
}

export function parseAdminListingForm(formData: FormData): {
  input: AdminListingInput | null;
  fieldErrors: FieldErrors;
} {
  const fieldErrors: FieldErrors = {};

  const title = validateRequiredString(
    readString(formData, "title"),
    "title",
    3,
    120,
    fieldErrors,
  );
  const description = validateRequiredString(
    readString(formData, "description"),
    "description",
    5,
    4000,
    fieldErrors,
  );
  const propertyType = validateRequiredString(
    readString(formData, "propertyType"),
    "propertyType",
    2,
    80,
    fieldErrors,
  );
  const addressText = validateRequiredString(
    readString(formData, "addressText"),
    "addressText",
    3,
    180,
    fieldErrors,
  );

  const province = validateRequiredString(
    readString(formData, "province"),
    "province",
    2,
    80,
    fieldErrors,
  );
  const district = validateRequiredString(
    readString(formData, "district"),
    "district",
    2,
    80,
    fieldErrors,
  );
  const town = validateRequiredString(
    readString(formData, "town"),
    "town",
    2,
    80,
    fieldErrors,
  );
  const localMunicipality = validateRequiredString(
    readString(formData, "localMunicipality"),
    "localMunicipality",
    2,
    80,
    fieldErrors,
  );
  const area = validateRequiredString(
    readString(formData, "area"),
    "area",
    2,
    80,
    fieldErrors,
  );
  const subArea = readString(formData, "subArea");
  if (subArea && (subArea.length < 2 || subArea.length > 80)) {
    fieldErrors.subArea = "Must be between 2 and 80 characters.";
  }

  const agentName = validateRequiredString(
    readString(formData, "agentName"),
    "agentName",
    2,
    80,
    fieldErrors,
  );
  const agentPhoneRaw = readString(formData, "agentPhone");
  const agentPhone = validateRequiredString(
    agentPhoneRaw,
    "agentPhone",
    7,
    20,
    fieldErrors,
  );
  if (agentPhone && !validatePhone(agentPhone)) {
    fieldErrors.agentPhone = "Phone format is invalid.";
  }

  const agentEmail = validateRequiredString(
    readString(formData, "agentEmail"),
    "agentEmail",
    5,
    120,
    fieldErrors,
  );
  if (agentEmail && !validateEmail(agentEmail)) {
    fieldErrors.agentEmail = "Email format is invalid.";
  }

  const agencyName = validateRequiredString(
    readString(formData, "agencyName"),
    "agencyName",
    2,
    100,
    fieldErrors,
  );

  const avatarUrlRaw = readString(formData, "avatarUrl");
  let avatarUrl: string | null = avatarUrlRaw || null;
  if (avatarUrl && avatarUrl.length > 300) {
    fieldErrors.avatarUrl = "Avatar URL must be 300 characters or fewer.";
  }

  if (avatarUrl) {
    try {
      new URL(avatarUrl);
    } catch {
      fieldErrors.avatarUrl = "Avatar URL must be a valid URL.";
      avatarUrl = null;
    }
  }

  const input: AdminListingInput = {
    title,
    description,
    price: validateRequiredInteger(
      readString(formData, "price"),
      "price",
      0,
      1000000000,
      fieldErrors,
    ),
    saleType: validateEnum(
      readString(formData, "saleType"),
      saleTypeValues,
      "saleType",
      fieldErrors,
    ),
    category: validateEnum(
      readString(formData, "category"),
      listingCategoryValues,
      "category",
      fieldErrors,
    ),
    propertyType,
    bedrooms: validateOptionalInteger(
      readString(formData, "bedrooms"),
      "bedrooms",
      0,
      30,
      fieldErrors,
    ),
    bathrooms: validateOptionalInteger(
      readString(formData, "bathrooms"),
      "bathrooms",
      0,
      30,
      fieldErrors,
    ),
    parking: validateOptionalInteger(
      readString(formData, "parking"),
      "parking",
      0,
      100,
      fieldErrors,
    ),
    erfSize: validateOptionalInteger(
      readString(formData, "erfSize"),
      "erfSize",
      0,
      100000000,
      fieldErrors,
    ),
    floorSize: validateOptionalInteger(
      readString(formData, "floorSize"),
      "floorSize",
      0,
      100000000,
      fieldErrors,
    ),
    addressText,
    images: parseImageValues(readString(formData, "images"), fieldErrors),
    lat: validateOptionalFloat(
      readString(formData, "lat"),
      "lat",
      -90,
      90,
      fieldErrors,
    ),
    lng: validateOptionalFloat(
      readString(formData, "lng"),
      "lng",
      -180,
      180,
      fieldErrors,
    ),
    featured: readCheckbox(formData, "featured"),
    publishedAt: parsePublishedAt(
      readString(formData, "publishedAt"),
      fieldErrors,
    ),
    status: validateEnum(
      readString(formData, "status"),
      listingStatusValues,
      "status",
      fieldErrors,
    ),
    province,
    district,
    localMunicipality,
    town,
    area,
    subArea,
    agentName,
    agentPhone,
    agentEmail,
    agencyName,
    avatarUrl,
    agentPpraVerified: readCheckbox(formData, "agentPpraVerified"),
  };

  return {
    input: Object.keys(fieldErrors).length > 0 ? null : input,
    fieldErrors,
  };
}

async function getOrCreateLocationId(
  input: AdminListingInput,
): Promise<string> {
  const canonicalName = input.subArea || input.area;
  const existingLocation = await prisma.location.findFirst({
    where: {
      province: input.province,
      district: input.district,
      localMunicipality: input.localMunicipality,
      town: input.town,
      area: input.area,
      subArea: input.subArea || null,
    },
    select: {
      id: true,
    },
  });

  if (existingLocation) {
    return existingLocation.id;
  }

  const location = await prisma.location.create({
    data: {
      province: input.province,
      district: input.district,
      localMunicipality: input.localMunicipality,
      town: input.town,
      area: input.area,
      subArea: input.subArea || null,
      locationType: input.subArea ? LocationType.SUB_AREA : LocationType.LOCALITY,
      locationScope: LocationScope.PRODUCT_DEFINED,
      canonicalName,
      canonicalSlug: toSlug(canonicalName),
      municipalityCode: getMunicipalityCode(input.localMunicipality),
      districtCode: vhembeDistrict.districtCode,
      sourceLabel: "Admin listing form",
      isCanonical: true,
      isSelectable: true,
      isBrowseLanding: true,
    },
    select: {
      id: true,
    },
  });

  return location.id;
}

async function upsertAgentId(input: AdminListingInput): Promise<string> {
  const existingAgent = await prisma.agent.findUnique({
    where: {
      email: input.agentEmail,
    },
    select: {
      ppraVerifiedAt: true,
    },
  });
  const ppraVerifiedAt = input.agentPpraVerified
    ? existingAgent?.ppraVerifiedAt ?? new Date()
    : null;

  const agent = await prisma.agent.upsert({
    where: {
      email: input.agentEmail,
    },
    update: {
      name: input.agentName,
      phone: input.agentPhone,
      agencyName: input.agencyName,
      avatarUrl: input.avatarUrl,
      ppraVerifiedAt,
    },
    create: {
      name: input.agentName,
      phone: input.agentPhone,
      email: input.agentEmail,
      agencyName: input.agencyName,
      avatarUrl: input.avatarUrl,
      ppraVerifiedAt,
    },
    select: {
      id: true,
    },
  });

  return agent.id;
}

export async function createAdminListing(
  input: AdminListingInput,
): Promise<Listing> {
  const [locationId, agentId] = await Promise.all([
    getOrCreateLocationId(input),
    upsertAgentId(input),
  ]);

  return prisma.listing.create({
    data: {
      title: input.title,
      description: input.description,
      price: input.price,
      saleType: input.saleType,
      category: input.category,
      propertyType: input.propertyType,
      bedrooms: input.bedrooms,
      bathrooms: input.bathrooms,
      parking: input.parking,
      erfSize: input.erfSize,
      floorSize: input.floorSize,
      addressText: input.addressText,
      images: input.images,
      lat: input.lat,
      lng: input.lng,
      featured: input.featured,
      publishedAt: input.publishedAt,
      status: input.status,
      locationId,
      agentId,
    },
  });
}

export async function updateAdminListing(
  listingId: string,
  input: AdminListingInput,
): Promise<Listing> {
  const [locationId, agentId] = await Promise.all([
    getOrCreateLocationId(input),
    upsertAgentId(input),
  ]);

  return prisma.listing.update({
    where: {
      id: listingId,
    },
    data: {
      title: input.title,
      description: input.description,
      price: input.price,
      saleType: input.saleType,
      category: input.category,
      propertyType: input.propertyType,
      bedrooms: input.bedrooms,
      bathrooms: input.bathrooms,
      parking: input.parking,
      erfSize: input.erfSize,
      floorSize: input.floorSize,
      addressText: input.addressText,
      images: input.images,
      lat: input.lat,
      lng: input.lng,
      featured: input.featured,
      publishedAt: input.publishedAt,
      status: input.status,
      locationId,
      agentId,
    },
  });
}

export async function deleteAdminListing(listingId: string): Promise<void> {
  await prisma.listing.delete({
    where: {
      id: listingId,
    },
  });
}

export function mapListingToAdminFormValues(
  listing: Listing & { location: Location; agent: Agent },
): AdminListingFormValues {
  return {
    title: listing.title,
    description: listing.description,
    price: String(listing.price),
    saleType: listing.saleType,
    category: listing.category,
    propertyType: listing.propertyType,
    bedrooms: listing.bedrooms?.toString() ?? "",
    bathrooms: listing.bathrooms?.toString() ?? "",
    parking: listing.parking?.toString() ?? "",
    erfSize: listing.erfSize?.toString() ?? "",
    floorSize: listing.floorSize?.toString() ?? "",
    addressText: listing.addressText,
    images: getImageUrls(listing.images).join(", "),
    lat: listing.lat?.toString() ?? "",
    lng: listing.lng?.toString() ?? "",
    featured: listing.featured,
    publishedAt: listing.publishedAt
      ? new Date(
          listing.publishedAt.getTime() -
            listing.publishedAt.getTimezoneOffset() * 60000,
        )
          .toISOString()
          .slice(0, 16)
      : "",
    status: listing.status,
    province: listing.location.province,
    district: listing.location.district,
    localMunicipality: listing.location.localMunicipality ?? "",
    town: listing.location.town,
    area: listing.location.area,
    subArea: listing.location.subArea ?? "",
    agentName: listing.agent.name,
    agentPhone: listing.agent.phone,
    agentEmail: listing.agent.email,
    agencyName: listing.agent.agencyName,
    avatarUrl: listing.agent.avatarUrl ?? "",
    agentPpraVerified: Boolean(listing.agent.ppraVerifiedAt),
  };
}
