"use client";

import { ListingCategory, ListingStatus, SaleType } from "@prisma/client";
import { useActionState, useMemo, useState } from "react";
import {
  uiButtonPrimaryClass,
  uiCardClass,
  uiErrorTextClass,
  uiInputClass,
} from "@/components/ui";
import {
  initialAdminListingActionState,
  type AdminListingActionState,
  type AdminListingFormValues,
} from "@/lib/admin-listings";

type ListingFormAction = (
  state: AdminListingActionState,
  formData: FormData,
) => Promise<AdminListingActionState>;

type AdminListingFormProps = {
  mode: "create" | "edit";
  listingId?: string;
  csrfToken: string;
  values: AdminListingFormValues;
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
};

function getFieldError(
  fieldErrors: Record<string, string>,
  field: string,
): string | undefined {
  return fieldErrors[field];
}

function ErrorText({
  fieldErrors,
  field,
}: {
  fieldErrors: Record<string, string>;
  field: string;
}) {
  const error = getFieldError(fieldErrors, field);
  if (!error) {
    return null;
  }

  return <p className={`text-xs ${uiErrorTextClass}`}>{error}</p>;
}

function getLocationKey(localMunicipality: string, town: string): string {
  return `${localMunicipality}|${town}`;
}

export function AdminListingForm({
  mode,
  listingId,
  csrfToken,
  values,
  action,
  localMunicipalityOptions,
  townOptionsByMunicipality,
  subAreaOptionsByLocation,
}: AdminListingFormProps) {
  const [state, formAction, isPending] = useActionState(
    action,
    initialAdminListingActionState,
  );
  const [localMunicipalityValue, setLocalMunicipalityValue] = useState(
    values.localMunicipality,
  );
  const [townValue, setTownValue] = useState(values.town);
  const [subAreaValue, setSubAreaValue] = useState(values.subArea);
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

  return (
    <form action={formAction} className={`space-y-6 p-5 ${uiCardClass}`}>
      {listingId && <input type="hidden" name="listingId" value={listingId} />}
      <input type="hidden" name="csrfToken" value={csrfToken} />

      <section className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Title</span>
          <input
            name="title"
            defaultValue={values.title}
            maxLength={120}
            required
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="title" />
        </label>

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
          <span className="font-medium">Sale type</span>
          <select
            name="saleType"
            defaultValue={values.saleType}
            className={uiInputClass}
          >
            {Object.values(SaleType).map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Category</span>
          <select
            name="category"
            defaultValue={values.category}
            className={uiInputClass}
          >
            {Object.values(ListingCategory).map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Property type</span>
          <input
            name="propertyType"
            defaultValue={values.propertyType}
            maxLength={80}
            required
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="propertyType" />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Status</span>
          <select
            name="status"
            defaultValue={values.status}
            className={uiInputClass}
          >
            {Object.values(ListingStatus).map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Publish at</span>
          <input
            type="datetime-local"
            name="publishedAt"
            defaultValue={values.publishedAt}
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="publishedAt" />
        </label>

        <label className="flex items-center gap-2 pt-7 text-sm">
          <input
            type="checkbox"
            name="featured"
            defaultChecked={values.featured}
            className="h-4 w-4 rounded border-[color:var(--border)]"
          />
          <span className="font-medium text-[color:var(--foreground)]">
            Featured listing
          </span>
        </label>
      </section>

      <label className="block space-y-1 text-sm">
        <span className="font-medium">Description</span>
        <textarea
          name="description"
          defaultValue={values.description}
          maxLength={4000}
          rows={4}
          required
          className={uiInputClass}
        />
        <ErrorText fieldErrors={state.fieldErrors} field="description" />
      </label>

      <section className="grid gap-3 md:grid-cols-5">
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
      </section>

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

      <section className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Latitude</span>
          <input
            type="text"
            name="lat"
            defaultValue={values.lat}
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="lat" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Longitude</span>
          <input
            type="text"
            name="lng"
            defaultValue={values.lng}
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="lng" />
        </label>
      </section>

      <label className="block space-y-1 text-sm">
        <span className="font-medium">Images (comma or newline separated)</span>
        <textarea
          name="images"
          defaultValue={values.images}
          rows={3}
          className={uiInputClass}
        />
        <ErrorText fieldErrors={state.fieldErrors} field="images" />
      </label>

      <section className="grid gap-3 md:grid-cols-2">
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
            required
            className={uiInputClass}
          >
            <option value="">Select municipality</option>
            {localMunicipalityOptions.map((option) => (
              <option
                key={option.localMunicipality}
                value={option.localMunicipality}
              >
                {option.localMunicipality} ({option.count})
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
                  {option.subArea} ({option.count})
                </option>
              ))}
            </select>
            <ErrorText fieldErrors={state.fieldErrors} field="subArea" />
          </label>
        ) : (
          <input type="hidden" name="subArea" value={subAreaValue} />
        )}
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Agent name</span>
          <input
            name="agentName"
            defaultValue={values.agentName}
            maxLength={80}
            required
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="agentName" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Agent phone</span>
          <input
            name="agentPhone"
            defaultValue={values.agentPhone}
            maxLength={20}
            required
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="agentPhone" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Agent email</span>
          <input
            type="email"
            name="agentEmail"
            defaultValue={values.agentEmail}
            maxLength={120}
            required
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="agentEmail" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Agency name</span>
          <input
            name="agencyName"
            defaultValue={values.agencyName}
            maxLength={100}
            required
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="agencyName" />
        </label>
        <label className="space-y-1 text-sm md:col-span-2">
          <span className="font-medium">Avatar URL</span>
          <input
            type="url"
            name="avatarUrl"
            defaultValue={values.avatarUrl}
            maxLength={300}
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="avatarUrl" />
        </label>
        <div className="space-y-2 text-sm md:col-span-2">
          <span className="font-medium">
            Launch-verified PPRA practitioner
          </span>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="agentPpraVerified"
              defaultChecked={values.agentPpraVerified}
              className="h-4 w-4 rounded border-[color:var(--border)]"
            />
            <span className="text-[color:var(--foreground)]">
              Allow this practitioner&apos;s listings to appear in the live
              public portal
            </span>
          </label>
          <p className="text-xs text-[color:var(--muted-foreground)]">
            Keep this off for demo data, unverified accounts, or practitioners
            who are not yet cleared for portal launch.
          </p>
        </div>
      </section>

      {state.error && (
        <p className={`text-sm ${uiErrorTextClass}`}>{state.error}</p>
      )}
      {state.ok && state.message && (
        <p className="text-sm text-[color:var(--accent-foreground)]">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className={uiButtonPrimaryClass}
      >
        {isPending
          ? "Saving..."
          : mode === "create"
            ? "Create listing"
            : "Save changes"}
      </button>
    </form>
  );
}
