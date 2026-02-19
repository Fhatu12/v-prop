"use client";

import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  uiButtonPrimaryClass,
  uiCardClass,
  uiInputClass,
} from "@/components/ui";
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
    <form onSubmit={onSubmit} className={`space-y-5 p-5 ${uiCardClass}`}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Route
          </span>
          <select
            name="routeType"
            defaultValue="forSale"
            className={uiInputClass}
          >
            {routeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Town
          </span>
          <select name="town" defaultValue="" className={uiInputClass}>
            <option value="">All towns</option>
            {towns.map((town) => (
              <option key={town} value={town}>
                {town}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Keyword
          </span>
          <input
            type="text"
            name="q"
            maxLength={120}
            placeholder="Search by title, address, or description"
            className={uiInputClass}
          />
        </label>

        <div className="space-y-1 text-sm sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Price range (ZAR)
          </span>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              name="minPrice"
              min={0}
              placeholder="Min"
              className={uiInputClass}
            />
            <input
              type="number"
              name="maxPrice"
              min={0}
              placeholder="Max"
              className={uiInputClass}
            />
          </div>
        </div>

        <label className="space-y-1 text-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Bedrooms (minimum)
          </span>
          <input
            type="number"
            name="bedrooms"
            min={0}
            placeholder="Any"
            className={uiInputClass}
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Property type
          </span>
          <input
            type="text"
            name="propertyType"
            placeholder="House, Apartment/Flat, Farm"
            className={uiInputClass}
          />
        </label>

        <label className="space-y-1 text-sm">
          <span className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Sort
          </span>
          <select name="sort" defaultValue="newest" className={uiInputClass}>
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <button type="submit" className={uiButtonPrimaryClass}>
        Search listings
      </button>
    </form>
  );
}
