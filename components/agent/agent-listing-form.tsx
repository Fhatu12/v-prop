"use client";

import { ListingCategory, SaleType } from "@prisma/client";
import { useActionState } from "react";
import {
  uiButtonPrimaryClass,
  uiCardClass,
  uiErrorTextClass,
  uiInputClass,
} from "@/components/ui";
import {
  initialAgentListingActionState,
  type AgentListingActionState,
  type AgentListingFormValues,
} from "@/lib/agent-listings";

type ListingFormAction = (
  state: AgentListingActionState,
  formData: FormData,
) => Promise<AgentListingActionState>;

type AgentListingFormProps = {
  mode: "create" | "edit";
  listingId?: string;
  csrfToken: string;
  values: AgentListingFormValues;
  action: ListingFormAction;
};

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

export function AgentListingForm({
  mode,
  listingId,
  csrfToken,
  values,
  action,
}: AgentListingFormProps) {
  const [state, formAction, isPending] = useActionState(
    action,
    initialAgentListingActionState,
  );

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
          <span className="font-medium">Town</span>
          <input
            name="town"
            defaultValue={values.town}
            maxLength={80}
            required
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="town" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Area</span>
          <input
            name="area"
            defaultValue={values.area}
            maxLength={80}
            required
            className={uiInputClass}
          />
          <ErrorText fieldErrors={state.fieldErrors} field="area" />
        </label>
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
            ? "Create draft"
            : "Save draft"}
      </button>
    </form>
  );
}
