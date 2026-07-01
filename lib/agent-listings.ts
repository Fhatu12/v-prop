import {
  ListingCategory,
  ListingStatus,
  LocationScope,
  LocationType,
  SaleType,
  type Listing,
  type Location,
} from "@prisma/client";
import { getImageUrls } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import {
  getMunicipalityCode,
  toSlug,
  vhembeDistrict,
} from "@/lib/vhembe-locations";

type FieldErrors = Record<string, string>;

export type AgentListingActionState = {
  ok: boolean;
  createdId?: string;
  message?: string;
  error?: string;
  fieldErrors: FieldErrors;
};

export const initialAgentListingActionState: AgentListingActionState = {
  ok: false,
  fieldErrors: {},
};

export type AgentListingFormValues = {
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
  province: string;
  district: string;
  localMunicipality: string;
  town: string;
  area: string;
  subArea: string;
};

type AgentListingInput = {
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
  province: string;
  district: string;
  localMunicipality: string;
  town: string;
  area: string;
  subArea: string;
};

const saleTypeValues = Object.values(SaleType);
const listingCategoryValues = Object.values(ListingCategory);

export const emptyAgentListingFormValues: AgentListingFormValues = {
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
  province: "Limpopo",
  district: "Vhembe",
  localMunicipality: "",
  town: "",
  area: "",
  subArea: "",
};

function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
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

function validateOptionalString(
  value: string,
  key: string,
  minLength: number,
  maxLength: number,
  fieldErrors: FieldErrors,
): string {
  if (!value) {
    return "";
  }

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

  if (images.length > 12) {
    fieldErrors.images = "Use up to 12 image URLs.";
  }

  const tooLongImage = images.find((image) => image.length > 300);
  if (tooLongImage) {
    fieldErrors.images = "Each image URL must be 300 characters or fewer.";
  }

  return images;
}

export function parseAgentListingForm(formData: FormData): {
  input: AgentListingInput | null;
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
  const localMunicipality = validateOptionalString(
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
  const subArea = validateOptionalString(
    readString(formData, "subArea"),
    "subArea",
    2,
    80,
    fieldErrors,
  );

  const input: AgentListingInput = {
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
    province,
    district,
    localMunicipality,
    town,
    area,
    subArea,
  };

  return {
    input: Object.keys(fieldErrors).length > 0 ? null : input,
    fieldErrors,
  };
}

export function parseAgentListingDraftForm(formData: FormData): {
  input: AgentListingInput | null;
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
  const propertyType = validateRequiredString(
    readString(formData, "propertyType"),
    "propertyType",
    2,
    80,
    fieldErrors,
  );
  const saleType = validateEnum(
    readString(formData, "saleType"),
    saleTypeValues,
    "saleType",
    fieldErrors,
  );
  const category = validateEnum(
    readString(formData, "category"),
    listingCategoryValues,
    "category",
    fieldErrors,
  );

  const price = validateOptionalInteger(
    readString(formData, "price"),
    "price",
    0,
    1000000000,
    fieldErrors,
  );

  const input: AgentListingInput = {
    title,
    description: validateOptionalString(
      readString(formData, "description"),
      "description",
      5,
      4000,
      fieldErrors,
    ),
    price: price ?? 0,
    saleType,
    category,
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
    addressText: validateOptionalString(
      readString(formData, "addressText"),
      "addressText",
      3,
      180,
      fieldErrors,
    ),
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
    province: validateOptionalString(
      readString(formData, "province"),
      "province",
      2,
      80,
      fieldErrors,
    ),
    district: validateOptionalString(
      readString(formData, "district"),
      "district",
      2,
      80,
      fieldErrors,
    ),
    localMunicipality: validateOptionalString(
      readString(formData, "localMunicipality"),
      "localMunicipality",
      2,
      80,
      fieldErrors,
    ),
    town: validateOptionalString(
      readString(formData, "town"),
      "town",
      2,
      80,
      fieldErrors,
    ),
    area: validateOptionalString(
      readString(formData, "area"),
      "area",
      2,
      80,
      fieldErrors,
    ),
    subArea: validateOptionalString(
      readString(formData, "subArea"),
      "subArea",
      2,
      80,
      fieldErrors,
    ),
  };

  return {
    input: Object.keys(fieldErrors).length > 0 ? null : input,
    fieldErrors,
  };
}

async function getOrCreateLocationId(
  input: AgentListingInput,
): Promise<string> {
  const canonicalName = input.subArea || input.area;
  const existingLocation = await prisma.location.findFirst({
    where: {
      province: input.province,
      district: input.district,
      localMunicipality: input.localMunicipality || null,
      town: input.town,
      area: input.area,
      subArea: input.subArea || null,
      locationType: input.subArea ? LocationType.SUB_AREA : LocationType.LOCALITY,
      locationScope: LocationScope.PRODUCT_DEFINED,
      canonicalName,
      canonicalSlug: toSlug(canonicalName),
      municipalityCode: getMunicipalityCode(input.localMunicipality),
      districtCode: vhembeDistrict.districtCode,
      sourceLabel: "Practitioner listing form",
      isCanonical: true,
      isSelectable: true,
      isBrowseLanding: true,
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
      localMunicipality: input.localMunicipality || null,
      town: input.town,
      area: input.area,
      subArea: input.subArea || null,
    },
    select: {
      id: true,
    },
  });

  return location.id;
}

export async function createAgentListing(
  agentId: string,
  input: AgentListingInput,
): Promise<Listing> {
  const locationId = await getOrCreateLocationId(input);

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
      listingImages: {
        create: input.images.map((url, index) => ({
          url,
          sortOrder: index,
        })),
      },
      lat: input.lat,
      lng: input.lng,
      featured: false,
      publishedAt: null,
      status: ListingStatus.DRAFT,
      locationId,
      agentId,
    },
  });
}

export async function updateAgentDraftListing(
  agentId: string,
  listingId: string,
  input: AgentListingInput,
): Promise<boolean> {
  const locationId = await getOrCreateLocationId(input);
  const result = await prisma.listing.updateMany({
    where: {
      id: listingId,
      agentId,
      status: ListingStatus.DRAFT,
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
      locationId,
      publishedAt: null,
      featured: false,
    },
  });

  return result.count > 0;
}

export async function deleteAgentDraftListing(
  agentId: string,
  listingId: string,
): Promise<boolean> {
  const result = await prisma.listing.deleteMany({
    where: {
      id: listingId,
      agentId,
      status: ListingStatus.DRAFT,
    },
  });

  return result.count > 0;
}

export async function submitAgentListingForReview(
  agentId: string,
  listingId: string,
): Promise<boolean> {
  const submitted = await prisma.$transaction(async (tx) => {
    const draftListing = await tx.listing.findFirst({
      where: {
        id: listingId,
        agentId,
        status: ListingStatus.DRAFT,
      },
      include: {
        location: true,
        listingImages: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          select: {
            url: true,
          },
        },
      },
    });
    if (!draftListing) {
      return false;
    }

    const imageCount = await tx.listingImage.count({
      where: {
        listingId,
      },
    });
    if (imageCount < 3) {
      return false;
    }
    if (
      !draftListing.location.localMunicipality ||
      !draftListing.location.town.trim()
    ) {
      return false;
    }

    const validationFormData = new FormData();
    validationFormData.set("title", draftListing.title);
    validationFormData.set("description", draftListing.description);
    validationFormData.set("price", String(draftListing.price));
    validationFormData.set("saleType", draftListing.saleType);
    validationFormData.set("category", draftListing.category);
    validationFormData.set("propertyType", draftListing.propertyType);
    validationFormData.set("bedrooms", draftListing.bedrooms?.toString() ?? "");
    validationFormData.set(
      "bathrooms",
      draftListing.bathrooms?.toString() ?? "",
    );
    validationFormData.set("parking", draftListing.parking?.toString() ?? "");
    validationFormData.set("erfSize", draftListing.erfSize?.toString() ?? "");
    validationFormData.set(
      "floorSize",
      draftListing.floorSize?.toString() ?? "",
    );
    validationFormData.set("addressText", draftListing.addressText);
    validationFormData.set("lat", draftListing.lat?.toString() ?? "");
    validationFormData.set("lng", draftListing.lng?.toString() ?? "");
    validationFormData.set("province", draftListing.location.province);
    validationFormData.set("district", draftListing.location.district);
    validationFormData.set(
      "localMunicipality",
      draftListing.location.localMunicipality ?? "",
    );
    validationFormData.set("town", draftListing.location.town);
    validationFormData.set("area", draftListing.location.area);
    validationFormData.set("subArea", draftListing.location.subArea ?? "");
    validationFormData.set(
      "images",
      draftListing.listingImages.map((image) => image.url).join(", "),
    );

    const { input } = parseAgentListingForm(validationFormData);
    if (!input) {
      return false;
    }

    const result = await tx.listing.updateMany({
      where: {
        id: listingId,
        agentId,
        status: ListingStatus.DRAFT,
      },
      data: {
        status: ListingStatus.PENDING_REVIEW,
        publishedAt: null,
        featured: false,
      },
    });

    return result.count === 1;
  });

  return submitted;
}

export function mapListingToAgentFormValues(
  listing: Listing & { location: Location },
): AgentListingFormValues {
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
    province: listing.location.province,
    district: listing.location.district,
    localMunicipality: listing.location.localMunicipality ?? "",
    town: listing.location.town,
    area: listing.location.area,
    subArea: listing.location.subArea ?? "",
  };
}
