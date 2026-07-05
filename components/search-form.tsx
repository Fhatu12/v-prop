"use client";

import type { FormEvent } from "react";
import Link from "next/link";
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
  variant?: "default" | "hero";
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

export function SearchForm({
  towns,
  townRouteMap,
  variant = "default",
}: SearchFormProps) {
  const router = useRouter();
  const isHero = variant === "hero";
  const formIdPrefix = `property-search-${variant}`;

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

  const primaryRoutes = routeOptions.slice(0, 2);

  return (
    <form
      onSubmit={onSubmit}
      className={`space-y-4 p-4 sm:space-y-5 sm:p-6 ${uiCardClass} ${
        isHero ? "bg-[color:var(--card)]/95 backdrop-blur" : ""
      }`}
    >
      {isHero ? (
        <>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {primaryRoutes.map((option) => (
                <label
                  key={option.value}
                  className="flex-1 min-w-[120px] cursor-pointer"
                >
                  <input
                    type="radio"
                    name="routeType"
                    value={option.value}
                    defaultChecked={option.value === "forSale"}
                    className="peer sr-only"
                  />
                  <span className="flex min-h-11 items-center justify-center rounded-2xl border border-[color:var(--border)] bg-[color:var(--muted)] px-4 py-3 text-sm font-semibold text-[color:var(--foreground)] transition peer-checked:border-[color:var(--accent)] peer-checked:bg-[color:var(--accent)] peer-checked:text-[color:var(--accent-foreground)]">
                    {option.label}
                  </span>
                </label>
              ))}
            </div>

            <div className="grid gap-2 sm:gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto]">
              <label className="space-y-1.5 text-sm">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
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

              <label className="space-y-1.5 text-sm">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
                  Keyword
                </span>
                <input
                  type="text"
                  name="q"
                  maxLength={120}
                  placeholder="Search by title, area, or description"
                  className={uiInputClass}
                />
              </label>

              <div className="space-y-1.5 text-sm md:min-w-[164px]">
                <span className="hidden text-xs font-semibold uppercase tracking-[0.16em] text-transparent md:block">
                  Search
                </span>
                <button
                  type="submit"
                  className={`${uiButtonPrimaryClass} w-full`}
                >
                  Search listings
                </button>
              </div>
            </div>
          </div>

          <details className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--muted)]/65 px-4 py-3">
            <summary className="cursor-pointer text-sm font-medium text-[color:var(--foreground)]">
              More filters
            </summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 text-sm">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
                  Price range (ZAR)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <label
                    htmlFor={`${formIdPrefix}-min-price`}
                    className="block"
                  >
                    <span className="sr-only">Minimum price</span>
                    <input
                      id={`${formIdPrefix}-min-price`}
                      type="number"
                      name="minPrice"
                      min={0}
                      placeholder="Min"
                      className={uiInputClass}
                    />
                  </label>
                  <label
                    htmlFor={`${formIdPrefix}-max-price`}
                    className="block"
                  >
                    <span className="sr-only">Maximum price</span>
                    <input
                      id={`${formIdPrefix}-max-price`}
                      type="number"
                      name="maxPrice"
                      min={0}
                      placeholder="Max"
                      className={uiInputClass}
                    />
                  </label>
                </div>
              </div>

              <label className="space-y-1.5 text-sm">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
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

              <label className="space-y-1.5 text-sm">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
                  Property type
                </span>
                <input
                  type="text"
                  name="propertyType"
                  placeholder="House, Apartment/Flat, Farm"
                  className={uiInputClass}
                />
              </label>

              <label
                htmlFor={`${formIdPrefix}-sort`}
                className="space-y-1.5 text-sm"
              >
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
                  Sort results
                </span>
                <select
                  id={`${formIdPrefix}-sort`}
                  name="sort"
                  defaultValue="newest"
                  className={uiInputClass}
                >
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </details>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[color:var(--muted-foreground)]">
            <span className="font-medium text-[color:var(--foreground)]">
              Need commercial?
            </span>
            <Link
              href="/commercial/for-sale"
              className="font-medium text-[var(--brand)]"
            >
              Commercial for sale
            </Link>
            <Link
              href="/commercial/to-rent"
              className="font-medium text-[var(--brand)]"
            >
              Commercial to rent
            </Link>
            <Link
              href="/areas/limpopo/vhembe"
              className="font-medium text-[var(--brand)]"
            >
              Browse Vhembe areas
            </Link>
          </div>
        </>
      ) : (
        <>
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
                <label
                  htmlFor={`${formIdPrefix}-min-price`}
                  className="block"
                >
                  <span className="sr-only">Minimum price</span>
                  <input
                    id={`${formIdPrefix}-min-price`}
                    type="number"
                    name="minPrice"
                    min={0}
                    placeholder="Min"
                    className={uiInputClass}
                  />
                </label>
                <label
                  htmlFor={`${formIdPrefix}-max-price`}
                  className="block"
                >
                  <span className="sr-only">Maximum price</span>
                  <input
                    id={`${formIdPrefix}-max-price`}
                    type="number"
                    name="maxPrice"
                    min={0}
                    placeholder="Max"
                    className={uiInputClass}
                  />
                </label>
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

            <label
              htmlFor={`${formIdPrefix}-sort`}
              className="space-y-1 text-sm"
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
                Sort results
              </span>
              <select
                id={`${formIdPrefix}-sort`}
                name="sort"
                defaultValue="newest"
                className={uiInputClass}
              >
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
        </>
      )}
    </form>
  );
}
