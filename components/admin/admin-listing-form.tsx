"use client";

import { ListingCategory, ListingStatus, SaleType } from "@prisma/client";
import { useActionState } from "react";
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

  return <p className="text-xs text-red-700">{error}</p>;
}

export function AdminListingForm({
  mode,
  listingId,
  csrfToken,
  values,
  action,
}: AdminListingFormProps) {
  const [state, formAction, isPending] = useActionState(
    action,
    initialAdminListingActionState,
  );

  return (
    <form
      action={formAction}
      className="space-y-6 rounded-xl border border-[var(--border)] bg-white p-5"
    >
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
          <ErrorText fieldErrors={state.fieldErrors} field="price" />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Sale type</span>
          <select
            name="saleType"
            defaultValue={values.saleType}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
          <ErrorText fieldErrors={state.fieldErrors} field="propertyType" />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Status</span>
          <select
            name="status"
            defaultValue={values.status}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
          <ErrorText fieldErrors={state.fieldErrors} field="publishedAt" />
        </label>

        <label className="flex items-center gap-2 pt-7 text-sm">
          <input
            type="checkbox"
            name="featured"
            defaultChecked={values.featured}
            className="h-4 w-4 rounded border-slate-300"
          />
          <span className="font-medium text-slate-700">Featured listing</span>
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
          className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
          className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
          <ErrorText fieldErrors={state.fieldErrors} field="lat" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Longitude</span>
          <input
            type="text"
            name="lng"
            defaultValue={values.lng}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
          className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
          <ErrorText fieldErrors={state.fieldErrors} field="area" />
        </label>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Agent name</span>
          <input
            name="agentName"
            defaultValue={values.agentName}
            maxLength={80}
            required
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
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
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
          <ErrorText fieldErrors={state.fieldErrors} field="avatarUrl" />
        </label>
      </section>

      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state.ok && state.message && (
        <p className="text-sm text-emerald-700">{state.message}</p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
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
