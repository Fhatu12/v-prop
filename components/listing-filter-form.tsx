"use client";

import Link from "next/link";
import {
  uiButtonPrimaryClass,
  uiButtonSecondaryClass,
  uiInputClass,
} from "@/components/ui";

type ListingFilterFormProps = {
  idPrefix: string;
  pathname: string;
  filters: {
    q?: string;
    town?: string;
    subArea?: string;
    minPrice?: number;
    maxPrice?: number;
    bedrooms?: number;
    propertyType?: string;
    sort: string;
    agentId?: string;
  };
  townOptions: string[];
  showSubAreaFilter: boolean;
  subAreaDirectory: Array<{
    subAreaSlug: string;
    subArea: string;
    forSaleCount: number;
    toRentCount: number;
  }>;
  saleType: "FOR_SALE" | "TO_RENT";
  townLockActive: boolean;
  lockedTown?: string;
  clearTownHref: string;
  clearAgentHref: string;
  clearTownRequested: boolean;
};

function getCountLabel(
  saleType: "FOR_SALE" | "TO_RENT",
  entry: { forSaleCount: number; toRentCount: number },
): number {
  return saleType === "FOR_SALE" ? entry.forSaleCount : entry.toRentCount;
}

export function ListingFilterForm({
  idPrefix,
  pathname,
  filters,
  townOptions,
  showSubAreaFilter,
  subAreaDirectory,
  saleType,
  townLockActive,
  lockedTown,
  clearTownHref,
  clearAgentHref,
  clearTownRequested,
}: ListingFilterFormProps) {
  const minPriceId = `${idPrefix}-min-price`;
  const maxPriceId = `${idPrefix}-max-price`;

  return (
    <form action={pathname} method="get" className="space-y-4">
      <label className="block space-y-1.5 text-sm">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
          Keyword
        </span>
        <input
          type="text"
          name="q"
          maxLength={120}
          defaultValue={filters.q ?? ""}
          placeholder="Title, description, address"
          className={uiInputClass}
        />
      </label>

      {townLockActive ? (
        <div className="space-y-2 rounded-2xl border border-[color:var(--border)] bg-[color:var(--muted)] px-4 py-3">
          <p className="text-sm font-medium text-[color:var(--foreground)]">
            Town locked: {lockedTown}
          </p>
          <input type="hidden" name="town" value={lockedTown} />
          <Link
            href={clearTownHref}
            className="text-xs font-medium text-[color:var(--brand)] underline"
          >
            Clear town lock
          </Link>
        </div>
      ) : (
        <label className="block space-y-1.5 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
            Town
          </span>
          <select
            name="town"
            defaultValue={filters.town ?? ""}
            className={uiInputClass}
          >
            <option value="">All towns</option>
            {townOptions.map((town) => (
              <option key={town} value={town}>
                {town}
              </option>
            ))}
          </select>
        </label>
      )}

      {showSubAreaFilter && (
        <label className="block space-y-1.5 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
            Sub-area
          </span>
          <select
            name="subArea"
            defaultValue={filters.subArea ?? ""}
            className={uiInputClass}
          >
            <option value="">All sub-areas</option>
            {subAreaDirectory.map((subAreaEntry) => (
              <option
                key={subAreaEntry.subAreaSlug}
                value={subAreaEntry.subArea}
              >
                {subAreaEntry.subArea} ({getCountLabel(saleType, subAreaEntry)})
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="space-y-1.5">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
          Price range (ZAR)
        </span>
        <div className="grid grid-cols-2 gap-2">
          <label htmlFor={minPriceId} className="block">
            <span className="sr-only">Minimum price</span>
            <input
              id={minPriceId}
              type="number"
              name="minPrice"
              min={0}
              defaultValue={filters.minPrice ?? ""}
              placeholder="Min"
              className={uiInputClass}
            />
          </label>
          <label htmlFor={maxPriceId} className="block">
            <span className="sr-only">Maximum price</span>
            <input
              id={maxPriceId}
              type="number"
              name="maxPrice"
              min={0}
              defaultValue={filters.maxPrice ?? ""}
              placeholder="Max"
              className={uiInputClass}
            />
          </label>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <label className="block space-y-1.5 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
            Bedrooms (minimum)
          </span>
          <input
            type="number"
            name="bedrooms"
            min={0}
            defaultValue={filters.bedrooms ?? ""}
            placeholder="Any"
            className={uiInputClass}
          />
        </label>

        <label className="block space-y-1.5 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">
            Property type
          </span>
          <input
            type="text"
            name="propertyType"
            defaultValue={filters.propertyType ?? ""}
            placeholder="House, Apartment/Flat, Farm"
            className={uiInputClass}
          />
        </label>
      </div>

      <input type="hidden" name="sort" value={filters.sort} />
      {filters.agentId && (
        <input type="hidden" name="agentId" value={filters.agentId} />
      )}
      {clearTownRequested && <input type="hidden" name="clearTown" value="1" />}

      {filters.agentId && (
        <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--muted)] px-4 py-3 text-xs text-[color:var(--muted-foreground)]">
          Agent filter is applied.{" "}
          <Link href={clearAgentHref} className="font-medium underline">
            Clear
          </Link>
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-2">
        <button type="submit" className={uiButtonPrimaryClass}>
          Apply filters
        </button>
        <Link href={pathname} className={uiButtonSecondaryClass}>
          Reset
        </Link>
      </div>
    </form>
  );
}
