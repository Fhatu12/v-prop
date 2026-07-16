"use client";

import Image from "next/image";
import { ListingCategory, SaleType } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import {
  uiButtonPrimaryClass,
  uiButtonSecondaryClass,
  uiCardClass,
  uiErrorTextClass,
  uiInputClass,
} from "@/components/ui";
import { toDisplayImageUrl } from "@/lib/format";
import {
  initialAgentListingActionState,
  type AgentListingActionState,
  type AgentListingFormValues,
} from "@/lib/agent-listings";
import { getVhembePropertyImageAlt } from "@/lib/vhembe-property-images";

type ListingFormAction = (
  state: AgentListingActionState,
  formData: FormData,
) => Promise<AgentListingActionState>;

type AgentListingImage = {
  id: string;
  url: string;
  sortOrder: number;
};

type AgentListingFormProps = {
  mode: "create" | "edit";
  listingId?: string;
  csrfToken: string;
  values: AgentListingFormValues;
  action: ListingFormAction;
  localMunicipalityOptions: Array<{
    localMunicipality: string;
    count: number;
  }>;
  townOptionsByMunicipality: Record<string, string[]>;
  subAreaOptionsByLocation: Record<
    string,
    Array<{
      subArea: string;
      count: number;
    }>
  >;
  initialImages?: AgentListingImage[];
};

type ImageMutationResponse = {
  ok?: boolean;
  error?: string;
  images?: Array<{
    id?: unknown;
    url?: unknown;
    sortOrder?: unknown;
  }>;
};

const saleTypeOptions = Object.values(SaleType);
const listingCategoryOptions = Object.values(ListingCategory);

const wizardSteps = [
  "Basics",
  "Location",
  "Pricing",
  "Features",
  "Photos",
  "Preview",
] as const;
const wizardResumeStepStorageKey = "agent-listing-wizard-resume-step";

function ErrorText({
  fieldErrors,
  field,
}: {
  fieldErrors: Record<string, string>;
  field: string;
}) {
  const error = fieldErrors[field];
  if (!error) {
    return null;
  }

  return <p className={`text-xs ${uiErrorTextClass}`}>{error}</p>;
}

function normalizeImages(
  images: ImageMutationResponse["images"],
): AgentListingImage[] {
  if (!Array.isArray(images)) {
    return [];
  }

  return images
    .map((image) => ({
      id: typeof image.id === "string" ? image.id : "",
      url: typeof image.url === "string" ? image.url : "",
      sortOrder:
        typeof image.sortOrder === "number"
          ? image.sortOrder
          : Number.MAX_SAFE_INTEGER,
    }))
    .filter((image) => image.id && image.url)
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .map((image, index) => ({ ...image, sortOrder: index }));
}

function normalizeInitialImages(
  images: AgentListingImage[],
): AgentListingImage[] {
  return [...images]
    .sort((left, right) => left.sortOrder - right.sortOrder)
    .map((image, index) => ({
      id: image.id,
      url: image.url,
      sortOrder: index,
    }));
}

function mapFieldToWizardStep(field: string): number {
  const fieldToStep: Record<string, number> = {
    title: 0,
    saleType: 0,
    category: 0,
    propertyType: 0,
    province: 1,
    district: 1,
    localMunicipality: 1,
    town: 1,
    area: 1,
    subArea: 1,
    addressText: 1,
    price: 2,
    erfSize: 2,
    floorSize: 2,
    lat: 2,
    lng: 2,
    bedrooms: 3,
    bathrooms: 3,
    parking: 3,
    description: 3,
    images: 4,
  };

  return fieldToStep[field] ?? 0;
}

function getValidEnumValue<T extends string>(
  value: string,
  values: readonly T[],
): T {
  if (values.includes(value as T)) {
    return value as T;
  }

  return values[0];
}

function toLabel(value: string): string {
  return value
    .split("-")
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

function getLocationKey(localMunicipality: string, town: string): string {
  return `${localMunicipality}|${town}`;
}

export function AgentListingForm({
  mode,
  listingId,
  csrfToken,
  values,
  action,
  localMunicipalityOptions,
  townOptionsByMunicipality,
  subAreaOptionsByLocation,
  initialImages = [],
}: AgentListingFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    action,
    initialAgentListingActionState,
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [currentListingId, setCurrentListingId] = useState(listingId ?? "");
  const [imageItems, setImageItems] = useState<AgentListingImage[]>(
    normalizeInitialImages(initialImages),
  );
  const [imageError, setImageError] = useState("");
  const [wizardCreateError, setWizardCreateError] = useState("");
  const [wizardCreateFieldErrors, setWizardCreateFieldErrors] = useState<
    Record<string, string>
  >({});
  const [isCreatingDraft, setIsCreatingDraft] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [activeImageId, setActiveImageId] = useState("");
  const [titleValue, setTitleValue] = useState(values.title);
  const [propertyTypeValue, setPropertyTypeValue] = useState(
    values.propertyType,
  );
  const [saleTypeValue, setSaleTypeValue] = useState<SaleType>(() =>
    getValidEnumValue(values.saleType, saleTypeOptions),
  );
  const [categoryValue, setCategoryValue] = useState<ListingCategory>(() =>
    getValidEnumValue(values.category, listingCategoryOptions),
  );
  const [localMunicipalityValue, setLocalMunicipalityValue] = useState(
    values.localMunicipality,
  );
  const [townValue, setTownValue] = useState(values.town);
  const [subAreaValue, setSubAreaValue] = useState(values.subArea);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const visibleFieldErrors = {
    ...state.fieldErrors,
    ...wizardCreateFieldErrors,
  };

  const imagesInputValue = useMemo(
    () => imageItems.map((image) => image.url).join(", "),
    [imageItems],
  );

  useEffect(() => {
    setCurrentListingId(listingId ?? "");
  }, [listingId]);

  useEffect(() => {
    setTitleValue(values.title);
    setPropertyTypeValue(values.propertyType);
    setSaleTypeValue(getValidEnumValue(values.saleType, saleTypeOptions));
    setCategoryValue(
      getValidEnumValue(values.category, listingCategoryOptions),
    );
    setLocalMunicipalityValue(values.localMunicipality);
    setTownValue(values.town);
    setSubAreaValue(values.subArea);
  }, [
    values.category,
    values.localMunicipality,
    values.propertyType,
    values.saleType,
    values.subArea,
    values.title,
    values.town,
  ]);

  const allTownOptions = useMemo(
    () =>
      Array.from(
        new Set(
          Object.values(townOptionsByMunicipality).flatMap((towns) => towns),
        ),
      ).sort((left, right) => left.localeCompare(right)),
    [townOptionsByMunicipality],
  );

  const availableTownOptions = useMemo(() => {
    const scopedOptions = !localMunicipalityValue
      ? allTownOptions
      : (townOptionsByMunicipality[localMunicipalityValue] ?? []);

    if (townValue && !scopedOptions.includes(townValue)) {
      return [...scopedOptions, townValue].sort((left, right) =>
        left.localeCompare(right),
      );
    }

    return scopedOptions;
  }, [
    allTownOptions,
    localMunicipalityValue,
    townOptionsByMunicipality,
    townValue,
  ]);

  const availableSubAreaOptions = useMemo(() => {
    const scopedOptions =
      localMunicipalityValue && townValue
        ? (subAreaOptionsByLocation[
            getLocationKey(localMunicipalityValue, townValue)
          ] ?? [])
        : [];

    if (
      subAreaValue &&
      !scopedOptions.some((option) => option.subArea === subAreaValue)
    ) {
      return [...scopedOptions, { subArea: subAreaValue, count: 0 }];
    }

    return scopedOptions;
  }, [
    localMunicipalityValue,
    subAreaOptionsByLocation,
    subAreaValue,
    townValue,
  ]);

  useEffect(() => {
    if (mode !== "edit" || !listingId || typeof window === "undefined") {
      return;
    }

    const serializedValue = window.sessionStorage.getItem(
      wizardResumeStepStorageKey,
    );
    if (!serializedValue) {
      return;
    }

    try {
      const parsedValue = JSON.parse(serializedValue) as {
        listingId?: string;
        stepIndex?: number;
      };
      if (parsedValue.listingId !== listingId) {
        return;
      }
      if (
        typeof parsedValue.stepIndex === "number" &&
        parsedValue.stepIndex >= 0 &&
        parsedValue.stepIndex < wizardSteps.length
      ) {
        setStepIndex(parsedValue.stepIndex);
      }
    } catch {
      // Ignore invalid resume state and continue with default step.
    } finally {
      window.sessionStorage.removeItem(wizardResumeStepStorageKey);
    }
  }, [listingId, mode]);

  useEffect(() => {
    const errorFields = Object.keys(state.fieldErrors ?? {});
    if (errorFields.length < 1) {
      return;
    }

    const firstErrorField = errorFields[0];
    setStepIndex(mapFieldToWizardStep(firstErrorField));
  }, [state.fieldErrors]);

  const isLastStep = stepIndex === wizardSteps.length - 1;
  const canManageImages = Boolean(currentListingId);

  function goNextStep() {
    setStepIndex((currentStep) =>
      Math.min(currentStep + 1, wizardSteps.length - 1),
    );
  }

  function goPreviousStep() {
    setStepIndex((currentStep) => Math.max(currentStep - 1, 0));
  }

  async function createDraftFromBasics(): Promise<void> {
    const formElement = formRef.current;
    if (!formElement) {
      return;
    }

    const rawFormData = new FormData(formElement);
    const readValue = (key: string) => {
      const value = rawFormData.get(key);
      return typeof value === "string" ? value.trim() : "";
    };

    const createFormData = new FormData();
    createFormData.set("csrfToken", csrfToken);
    createFormData.set("wizardCreate", "1");
    createFormData.set("title", readValue("title"));
    createFormData.set("propertyType", readValue("propertyType"));
    createFormData.set("saleType", readValue("saleType"));
    createFormData.set("category", readValue("category"));

    setWizardCreateError("");
    setWizardCreateFieldErrors({});
    setIsCreatingDraft(true);

    try {
      const result = await action(
        initialAgentListingActionState,
        createFormData,
      );

      if (result.ok && result.createdId) {
        setWizardCreateFieldErrors({});
        setCurrentListingId(result.createdId);
        setStepIndex(1);
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem(
            wizardResumeStepStorageKey,
            JSON.stringify({
              listingId: result.createdId,
              stepIndex: 1,
            }),
          );
        }
        router.replace(`/agent/listings/${result.createdId}`);
        return;
      }

      setWizardCreateFieldErrors(result.fieldErrors ?? {});
      setWizardCreateError(result.error || "Unable to create draft listing.");
    } catch {
      setWizardCreateFieldErrors({});
      setWizardCreateError("Unable to create draft listing.");
    } finally {
      setIsCreatingDraft(false);
    }
  }

  async function handleNextStepClick(): Promise<void> {
    if (mode === "create" && !currentListingId && stepIndex === 0) {
      await createDraftFromBasics();
      return;
    }

    goNextStep();
  }

  function getPreviewValues() {
    const formElement = formRef.current;
    if (!formElement) {
      return values;
    }

    const formData = new FormData(formElement);
    const valueOf = (key: string) => {
      const value = formData.get(key);
      return typeof value === "string" ? value.trim() : "";
    };

    return {
      title: valueOf("title"),
      saleType: valueOf("saleType"),
      category: valueOf("category"),
      propertyType: valueOf("propertyType"),
      localMunicipality: valueOf("localMunicipality"),
      town: valueOf("town"),
      area: valueOf("area"),
      subArea: valueOf("subArea"),
      addressText: valueOf("addressText"),
      price: valueOf("price"),
      bedrooms: valueOf("bedrooms"),
      bathrooms: valueOf("bathrooms"),
      parking: valueOf("parking"),
      description: valueOf("description"),
    };
  }

  async function applyImageMutation(request: Promise<Response>) {
    const response = await request;
    const payload = (await response
      .json()
      .catch(() => null)) as ImageMutationResponse | null;

    if (!response.ok || !payload?.ok) {
      setImageError(payload?.error || "Unable to update photos.");
      return false;
    }

    setImageItems(normalizeImages(payload.images));
    setImageError("");
    return true;
  }

  async function handleUploadImages() {
    if (!canManageImages || !currentListingId) {
      setImageError("Create the draft first, then upload photos.");
      return;
    }

    const files = fileInputRef.current?.files;
    if (!files || files.length < 1) {
      setImageError("Choose at least one image to upload.");
      return;
    }

    if (files.length > 6) {
      setImageError("Upload up to 6 images at a time.");
      return;
    }

    setIsUploading(true);
    setImageError("");

    try {
      const formData = new FormData();
      Array.from(files).forEach((file) => {
        formData.append("files", file);
      });

      const success = await applyImageMutation(
        fetch(`/api/agent/listings/${currentListingId}/images`, {
          method: "POST",
          body: formData,
          headers: {
            "x-csrf-token": csrfToken,
          },
        }),
      );

      if (success && fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch {
      setImageError("Unable to upload images.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDeleteImage(imageId: string) {
    if (!currentListingId) {
      return;
    }

    setActiveImageId(imageId);
    setImageError("");

    try {
      await applyImageMutation(
        fetch(`/api/agent/listings/${currentListingId}/images`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            "x-csrf-token": csrfToken,
          },
          body: JSON.stringify({ imageId }),
        }),
      );
    } catch {
      setImageError("Unable to delete image.");
    } finally {
      setActiveImageId("");
    }
  }

  async function handleMoveImage(index: number, direction: -1 | 1) {
    if (!currentListingId) {
      return;
    }

    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= imageItems.length) {
      return;
    }

    const nextImages = [...imageItems];
    const [movedImage] = nextImages.splice(index, 1);
    nextImages.splice(targetIndex, 0, movedImage);
    const optimisticImages = nextImages.map((image, nextOrder) => ({
      ...image,
      sortOrder: nextOrder,
    }));

    setImageItems(optimisticImages);
    setImageError("");

    try {
      const success = await applyImageMutation(
        fetch(`/api/agent/listings/${currentListingId}/images`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-csrf-token": csrfToken,
          },
          body: JSON.stringify({
            orderedIds: optimisticImages.map((image) => image.id),
          }),
        }),
      );

      if (!success) {
        setImageItems(imageItems);
      }
    } catch {
      setImageItems(imageItems);
      setImageError("Unable to reorder images.");
    }
  }

  const previewValues = getPreviewValues();

  return (
    <form
      ref={formRef}
      action={formAction}
      className={`space-y-5 p-6 ${uiCardClass}`}
    >
      {currentListingId ? (
        <input type="hidden" name="listingId" value={currentListingId} />
      ) : null}
      <input type="hidden" name="csrfToken" value={csrfToken} />
      <input type="hidden" name="images" value={imagesInputValue} />

      <ol className="grid gap-2 sm:grid-cols-6">
        {wizardSteps.map((wizardStep, index) => {
          const isActive = stepIndex === index;
          return (
            <li
              key={wizardStep}
              className={`rounded-xl border px-3 py-2 text-center text-xs font-medium ${
                isActive
                  ? "border-[color:var(--ring)] bg-[color:var(--muted)] text-[color:var(--foreground)]"
                  : "border-[color:var(--border)] text-[color:var(--muted-foreground)]"
              }`}
            >
              {index + 1}. {wizardStep}
            </li>
          );
        })}
      </ol>

      <section className={stepIndex === 0 ? "space-y-3" : "hidden"}>
        <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
          Basics
        </h3>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="font-medium">Title</span>
            <input
              name="title"
              value={titleValue}
              onChange={(event) => setTitleValue(event.target.value)}
              maxLength={120}
              required
              className={uiInputClass}
            />
            <ErrorText fieldErrors={visibleFieldErrors} field="title" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Property type</span>
            <input
              name="propertyType"
              value={propertyTypeValue}
              onChange={(event) => setPropertyTypeValue(event.target.value)}
              maxLength={80}
              required
              className={uiInputClass}
            />
            <ErrorText fieldErrors={visibleFieldErrors} field="propertyType" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Sale type</span>
            <select
              name="saleType"
              value={saleTypeValue}
              onChange={(event) =>
                setSaleTypeValue(event.target.value as SaleType)
              }
              className={uiInputClass}
            >
              {saleTypeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <ErrorText fieldErrors={visibleFieldErrors} field="saleType" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Category</span>
            <select
              name="category"
              value={categoryValue}
              onChange={(event) =>
                setCategoryValue(event.target.value as ListingCategory)
              }
              className={uiInputClass}
            >
              {listingCategoryOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <ErrorText fieldErrors={visibleFieldErrors} field="category" />
          </label>
        </div>
      </section>

      <section className={stepIndex === 1 ? "space-y-3" : "hidden"}>
        <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
          Location
        </h3>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Address</span>
          <input
            name="addressText"
            defaultValue={values.addressText}
            maxLength={180}
            required
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="addressText" />
        </label>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="font-medium">Province</span>
            <input
              name="province"
              defaultValue={values.province}
              maxLength={80}
              required
              className={uiInputClass}
            />
            <ErrorText fieldErrors={state.fieldErrors} field="province" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">District</span>
            <input
              name="district"
              defaultValue={values.district}
              maxLength={80}
              required
              className={uiInputClass}
            />
            <ErrorText fieldErrors={state.fieldErrors} field="district" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Local municipality</span>
            <select
              name="localMunicipality"
              value={localMunicipalityValue}
              onChange={(event) => {
                setLocalMunicipalityValue(event.target.value);
                setTownValue("");
                setSubAreaValue("");
              }}
              required={mode === "create"}
              className={uiInputClass}
            >
              <option value="">Select municipality</option>
              {localMunicipalityOptions.map((option) => (
                <option
                  key={option.localMunicipality}
                  value={option.localMunicipality}
                >
                  {toLabel(option.localMunicipality)} ({option.count})
                </option>
              ))}
            </select>
            <ErrorText
              fieldErrors={state.fieldErrors}
              field="localMunicipality"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Market node / locality</span>
            <select
              name="town"
              value={townValue}
              onChange={(event) => {
                setTownValue(event.target.value);
                setSubAreaValue("");
              }}
              required
              className={uiInputClass}
            >
              <option value="">Select locality</option>
              {availableTownOptions.map((townOption) => (
                <option key={townOption} value={townOption}>
                  {townOption}
                </option>
              ))}
            </select>
            <ErrorText fieldErrors={state.fieldErrors} field="town" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Area / suburb / village</span>
            <input
              name="area"
              defaultValue={values.area}
              maxLength={80}
              required
              className={uiInputClass}
            />
            <ErrorText fieldErrors={state.fieldErrors} field="area" />
          </label>
          {availableSubAreaOptions.length > 0 ? (
            <label className="space-y-1 text-sm">
              <span className="font-medium">Sub-area (optional)</span>
              <select
                name="subArea"
                value={subAreaValue}
                onChange={(event) => setSubAreaValue(event.target.value)}
                className={uiInputClass}
              >
                <option value="">Select sub-area</option>
                {availableSubAreaOptions.map((option) => (
                  <option key={option.subArea} value={option.subArea}>
                    {toLabel(option.subArea)} ({option.count})
                  </option>
                ))}
              </select>
              <ErrorText fieldErrors={state.fieldErrors} field="subArea" />
            </label>
          ) : (
            <input type="hidden" name="subArea" value={subAreaValue} />
          )}
        </div>
      </section>

      <section className={stepIndex === 2 ? "space-y-3" : "hidden"}>
        <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
          Pricing
        </h3>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="font-medium">Price</span>
            <input
              type="number"
              name="price"
              defaultValue={values.price}
              min={0}
              required
              className={uiInputClass}
            />
            <ErrorText fieldErrors={state.fieldErrors} field="price" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Erf size (sqm)</span>
            <input
              type="number"
              name="erfSize"
              defaultValue={values.erfSize}
              min={0}
              className={uiInputClass}
            />
            <ErrorText fieldErrors={state.fieldErrors} field="erfSize" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Floor size (sqm)</span>
            <input
              type="number"
              name="floorSize"
              defaultValue={values.floorSize}
              min={0}
              className={uiInputClass}
            />
            <ErrorText fieldErrors={state.fieldErrors} field="floorSize" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Latitude (optional)</span>
            <input
              type="text"
              name="lat"
              defaultValue={values.lat}
              className={uiInputClass}
            />
            <ErrorText fieldErrors={state.fieldErrors} field="lat" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Longitude (optional)</span>
            <input
              type="text"
              name="lng"
              defaultValue={values.lng}
              className={uiInputClass}
            />
            <ErrorText fieldErrors={state.fieldErrors} field="lng" />
          </label>
        </div>
      </section>

      <section className={stepIndex === 3 ? "space-y-3" : "hidden"}>
        <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
          Features
        </h3>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="space-y-1 text-sm">
            <span className="font-medium">Bedrooms</span>
            <input
              type="number"
              name="bedrooms"
              defaultValue={values.bedrooms}
              min={0}
              className={uiInputClass}
            />
            <ErrorText fieldErrors={state.fieldErrors} field="bedrooms" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Bathrooms</span>
            <input
              type="number"
              name="bathrooms"
              defaultValue={values.bathrooms}
              min={0}
              className={uiInputClass}
            />
            <ErrorText fieldErrors={state.fieldErrors} field="bathrooms" />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Parking</span>
            <input
              type="number"
              name="parking"
              defaultValue={values.parking}
              min={0}
              className={uiInputClass}
            />
            <ErrorText fieldErrors={state.fieldErrors} field="parking" />
          </label>
        </div>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Description</span>
          <textarea
            name="description"
            defaultValue={values.description}
            maxLength={4000}
            rows={5}
            required
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="description" />
        </label>
      </section>

      <section className={stepIndex === 4 ? "space-y-3" : "hidden"}>
        <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
          Photos
        </h3>
        <p className="text-sm text-[color:var(--muted-foreground)]">
          Upload JPG/PNG/WEBP images. You can upload up to 12 images per
          listing.
        </p>
        {canManageImages ? null : (
          <p className={`text-sm ${uiErrorTextClass}`}>
            Create the draft first to start uploading photos.
          </p>
        )}
        <div className="flex flex-wrap items-end gap-2">
          <label className="block text-sm">
            <span className="sr-only">Upload listing photos</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={!canManageImages || isUploading}
              className={uiInputClass}
            />
          </label>
          <button
            type="button"
            onClick={handleUploadImages}
            disabled={!canManageImages || isUploading}
            className={uiButtonSecondaryClass}
          >
            {isUploading ? "Uploading..." : "Upload photos"}
          </button>
        </div>
        {imageError ? (
          <p className={`text-sm ${uiErrorTextClass}`}>{imageError}</p>
        ) : null}
        {imageItems.length < 1 ? (
          <p className="text-sm text-[color:var(--muted-foreground)]">
            No photos uploaded yet.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {imageItems.map((image, index) => {
              const imageSrc = toDisplayImageUrl(image.url);
              const imageAlt = getVhembePropertyImageAlt(
                imageSrc,
                `Listing photo ${index + 1}`,
              );

              return (
                <li key={image.id} className={`space-y-2 p-3 ${uiCardClass}`}>
                  <div className="relative h-36 overflow-hidden rounded-xl">
                    <Image
                      src={imageSrc}
                      alt={imageAlt}
                      fill
                      unoptimized={imageSrc.endsWith(".svg")}
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleMoveImage(index, -1)}
                      disabled={index === 0 || activeImageId === image.id}
                      className={uiButtonSecondaryClass}
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveImage(index, 1)}
                      disabled={
                        index === imageItems.length - 1 ||
                        activeImageId === image.id
                      }
                      className={uiButtonSecondaryClass}
                    >
                      Down
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteImage(image.id)}
                      disabled={activeImageId === image.id}
                      className={uiButtonSecondaryClass}
                    >
                      {activeImageId === image.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className={stepIndex === 5 ? "space-y-3" : "hidden"}>
        <h3 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
          Preview
        </h3>
        <div className={`space-y-2 p-4 ${uiCardClass}`}>
          <p className="text-sm">
            <span className="font-medium">Title:</span>{" "}
            {previewValues.title || "Not set"}
          </p>
          <p className="text-sm">
            <span className="font-medium">Type:</span>{" "}
            {previewValues.saleType || "Not set"} /{" "}
            {previewValues.category || "Not set"}
          </p>
          <p className="text-sm">
            <span className="font-medium">Property:</span>{" "}
            {previewValues.propertyType || "Not set"}
          </p>
          <p className="text-sm">
            <span className="font-medium">Location:</span>{" "}
            {[
              previewValues.localMunicipality,
              previewValues.town,
              previewValues.area,
              previewValues.subArea,
            ]
              .filter(Boolean)
              .join(", ") || "Not set"}
          </p>
          <p className="text-sm">
            <span className="font-medium">Address:</span>{" "}
            {previewValues.addressText || "Not set"}
          </p>
          <p className="text-sm">
            <span className="font-medium">Price:</span>{" "}
            {previewValues.price || "Not set"}
          </p>
          <p className="text-sm">
            <span className="font-medium">Bedrooms/Bathrooms/Parking:</span>{" "}
            {previewValues.bedrooms || "0"} / {previewValues.bathrooms || "0"} /{" "}
            {previewValues.parking || "0"}
          </p>
          <p className="text-sm">
            <span className="font-medium">Photos:</span> {imageItems.length}
          </p>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            Save this draft now, then submit for review when all details are
            complete.
          </p>
        </div>
      </section>

      {state.error ? (
        <p className={`text-sm ${uiErrorTextClass}`}>{state.error}</p>
      ) : null}
      {process.env.NODE_ENV !== "production" && state.error ? (
        <p className="text-xs text-[color:var(--muted-foreground)]">
          Invalid fields: {Object.keys(state.fieldErrors ?? {}).join(", ")}
        </p>
      ) : null}
      {wizardCreateError ? (
        <p className={`text-sm ${uiErrorTextClass}`}>{wizardCreateError}</p>
      ) : null}
      {process.env.NODE_ENV !== "production" && wizardCreateError ? (
        <p className="text-xs text-[color:var(--muted-foreground)]">
          Invalid fields:{" "}
          {Object.keys(wizardCreateFieldErrors ?? {}).join(", ")}
        </p>
      ) : null}
      {state.ok && state.message ? (
        <p className="text-sm text-[color:var(--accent-foreground)]">
          {state.message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={goPreviousStep}
          disabled={stepIndex === 0 || isPending || isCreatingDraft}
          className={uiButtonSecondaryClass}
        >
          Back
        </button>
        {!isLastStep ? (
          <button
            type="button"
            onClick={handleNextStepClick}
            disabled={isPending || isCreatingDraft}
            className={uiButtonPrimaryClass}
          >
            {isCreatingDraft ? "Creating..." : "Next"}
          </button>
        ) : (
          <button
            type="submit"
            disabled={isPending || isCreatingDraft}
            className={uiButtonPrimaryClass}
          >
            {isPending
              ? "Saving..."
              : mode === "create"
                ? "Create draft"
                : "Save draft"}
          </button>
        )}
      </div>
    </form>
  );
}
