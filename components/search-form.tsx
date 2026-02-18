"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { buildAreaPath, type TownRouteMapEntry } from "@/lib/listings";

type SearchFormProps = {
  towns: string[];
  townRouteMap: Record<string, TownRouteMapEntry>;
};

const routeTargets = {
  forSale: "/for-sale",
  toRent: "/to-rent",
  commercialForSale: "/commercial/for-sale",
  commercialToRent: "/commercial/to-rent",
} as const;

type RouteTarget = keyof typeof routeTargets;

const routeOptions: Array<{ value: RouteTarget; label: string }> = [
  { value: "forSale", label: "Buy" },
  { value: "toRent", label: "Rent" },
  { value: "commercialForSale", label: "Commercial For Sale" },
  { value: "commercialToRent", label: "Commercial To Rent" },
];

const sortOptions = [
  { value: "newest", label: "Newest" },
  { value: "priceAsc", label: "Price: Low to High" },
  { value: "priceDesc", label: "Price: High to Low" },
];

function getFieldValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function SearchForm({ towns, townRouteMap }: SearchFormProps) {
  const router = useRouter();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const routeType = (getFieldValue(formData, "routeType") ||
      "forSale") as RouteTarget;
    const selectedTown = getFieldValue(formData, "town");
    const townRoute = selectedTown ? townRouteMap[selectedTown] : undefined;
    const useAreaPath =
      Boolean(selectedTown && townRoute) &&
      (routeType === "forSale" || routeType === "toRent");
    const targetRoute = useAreaPath
      ? buildAreaPath(
          routeType === "forSale" ? "/for-sale" : "/to-rent",
          townRoute as TownRouteMapEntry,
        )
      : (routeTargets[routeType] ?? routeTargets.forSale);
    const queryParams = new URLSearchParams();

    // Keep only populated filters in the URL to keep links clean.
    [
      "q",
      "town",
      "minPrice",
      "maxPrice",
      "bedrooms",
      "propertyType",
      "sort",
    ].forEach((key) => {
      const value = getFieldValue(formData, key);
      if (key === "town" && useAreaPath) {
        return;
      }

      if (value && !(key === "sort" && value === "newest")) {
        queryParams.set(key, value);
      }
    });

    const queryString = queryParams.toString();
    router.push(queryString ? `${targetRoute}?${queryString}` : targetRoute);
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Route</span>
          <select
            name="routeType"
            defaultValue="forSale"
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          >
            {routeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Town</span>
          <select
            name="town"
            defaultValue=""
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          >
            <option value="">All towns</option>
            {towns.map((town) => (
              <option key={town} value={town}>
                {town}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm sm:col-span-2">
          <span className="font-medium">Keyword</span>
          <input
            type="text"
            name="q"
            maxLength={120}
            placeholder="Search by title, address, or description"
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </label>

        <div className="space-y-1 text-sm sm:col-span-2">
          <span className="font-medium">Price range (ZAR)</span>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              name="minPrice"
              min={0}
              placeholder="Min"
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
            <input
              type="number"
              name="maxPrice"
              min={0}
              placeholder="Max"
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </div>
        </div>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Bedrooms (minimum)</span>
          <input
            type="number"
            name="bedrooms"
            min={0}
            placeholder="Any"
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Property type</span>
          <input
            type="text"
            name="propertyType"
            placeholder="House, Apartment/Flat, Farm"
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="font-medium">Sort</span>
          <select
            name="sort"
            defaultValue="newest"
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <button
        type="submit"
        className="rounded-md bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
      >
        Search listings
      </button>
    </form>
  );
}
