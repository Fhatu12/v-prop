import Link from "next/link";
import { ListingFilterForm } from "@/components/listing-filter-form";
import { ListingCard } from "@/components/listing-card";
import { SectionCarousel } from "@/components/section-carousel";
import {
  uiButtonSecondaryClass,
  uiCardClass,
  uiInputClass,
  uiSectionCardClass,
} from "@/components/ui";
import {
  buildPageHref,
  getListingResults,
  getVhembeSubAreaDirectoryByLocation,
  getTownOptions,
  parseListingFilters,
  type ListingQueryOptions,
  type RouteSearchParams,
} from "@/lib/listings";
import type { SectionImage } from "@/lib/section-images";

type ListingResultsPageProps = {
  pathname: string;
  title: string;
  subtitle: string;
  queryOptions: ListingQueryOptions;
  searchParams: RouteSearchParams;
  lockedTown?: string;
  carouselImages?: SectionImage[];
};

function getSearchValue(
  searchParams: RouteSearchParams,
  key: string,
): string | undefined {
  const value = searchParams[key];
  if (Array.isArray(value)) {
    return value[0];
  }

  return value?.trim() || undefined;
}

function buildQueryHref(
  pathname: string,
  searchParams: RouteSearchParams,
  updates: Record<string, string | undefined>,
): string {
  const urlSearchParams = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    const nextValue = Array.isArray(value) ? value[0] : value;
    if (nextValue?.trim()) {
      urlSearchParams.set(key, nextValue.trim());
    }
  });

  Object.entries(updates).forEach(([key, value]) => {
    if (value) {
      urlSearchParams.set(key, value);
    } else {
      urlSearchParams.delete(key);
    }
  });

  const queryString = urlSearchParams.toString();
  return queryString ? `${pathname}?${queryString}` : pathname;
}

function getActiveFilterLabels(searchParams: RouteSearchParams): string[] {
  const labels: string[] = [];
  const town = getSearchValue(searchParams, "town");
  const minPrice = getSearchValue(searchParams, "minPrice");
  const maxPrice = getSearchValue(searchParams, "maxPrice");
  const bedrooms = getSearchValue(searchParams, "bedrooms");
  const propertyType = getSearchValue(searchParams, "propertyType");
  const subArea = getSearchValue(searchParams, "subArea");
  const keyword = getSearchValue(searchParams, "q");
  const agentId = getSearchValue(searchParams, "agentId");

  if (town) {
    labels.push(`Town: ${town}`);
  }

  if (minPrice) {
    labels.push(`Min: R${minPrice}`);
  }

  if (maxPrice) {
    labels.push(`Max: R${maxPrice}`);
  }

  if (bedrooms) {
    labels.push(`Bedrooms: ${bedrooms}+`);
  }

  if (propertyType) {
    labels.push(`Type: ${propertyType}`);
  }

  if (subArea) {
    labels.push(`Sub-area: ${subArea}`);
  }

  if (keyword) {
    labels.push(`Keyword: ${keyword}`);
  }

  if (agentId) {
    labels.push("Agent filter active");
  }

  return labels;
}

export async function ListingResultsPage({
  pathname,
  title,
  subtitle,
  queryOptions,
  searchParams,
  lockedTown,
  carouselImages,
}: ListingResultsPageProps) {
  const scopedMunicipality = queryOptions.locationContext?.localMunicipality;
  const scopedTown = queryOptions.locationContext?.town;

  const [result, townOptions, subAreaDirectory] = await Promise.all([
    getListingResults(queryOptions, searchParams).catch(() => null),
    getTownOptions().catch(() => []),
    scopedMunicipality && scopedTown
      ? getVhembeSubAreaDirectoryByLocation(
          scopedMunicipality,
          scopedTown,
        ).catch(() => [])
      : Promise.resolve([]),
  ]);
  const fallbackFilters = parseListingFilters(searchParams);
  const listings = result?.listings ?? [];
  const filters = result?.filters ?? fallbackFilters;
  const pagination = result?.pagination ?? {
    page: 1,
    totalPages: 1,
    totalCount: 0,
    pageSize: 6,
  };
  const hasLoadError = !result;
  const activeFilterLabels = getActiveFilterLabels(searchParams);
  const clearAgentHref = buildQueryHref(pathname, searchParams, {
    agentId: undefined,
    page: undefined,
  });
  const townLockActive = Boolean(
    lockedTown && getSearchValue(searchParams, "clearTown") !== "1",
  );
  const clearTownHref = buildQueryHref(pathname, searchParams, {
    town: undefined,
    subArea: undefined,
    clearTown: "1",
    page: undefined,
  });
  const showSubAreaFilter =
    subAreaDirectory.length > 0 && !queryOptions.locationContext?.subArea;
  const activeFilterCount = activeFilterLabels.length;
  const sortSelectId = "listing-results-sort";

  function renderSortHiddenFields() {
    return (
      <>
        {filters.town && (
          <input type="hidden" name="town" value={filters.town} />
        )}
        {filters.subArea && (
          <input type="hidden" name="subArea" value={filters.subArea} />
        )}
        {filters.minPrice !== undefined && (
          <input
            type="hidden"
            name="minPrice"
            value={String(filters.minPrice)}
          />
        )}
        {filters.maxPrice !== undefined && (
          <input
            type="hidden"
            name="maxPrice"
            value={String(filters.maxPrice)}
          />
        )}
        {filters.bedrooms !== undefined && (
          <input
            type="hidden"
            name="bedrooms"
            value={String(filters.bedrooms)}
          />
        )}
        {filters.propertyType && (
          <input
            type="hidden"
            name="propertyType"
            value={filters.propertyType}
          />
        )}
        {filters.q && <input type="hidden" name="q" value={filters.q} />}
        {filters.agentId && (
          <input type="hidden" name="agentId" value={filters.agentId} />
        )}
        {getSearchValue(searchParams, "clearTown") === "1" && (
          <input type="hidden" name="clearTown" value="1" />
        )}
      </>
    );
  }

  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted-foreground)]">
          Vhembe property search
        </p>
        <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted-foreground)]">
          {subtitle}
        </p>
      </section>
      {carouselImages && carouselImages.length > 0 && (
        <SectionCarousel images={carouselImages} />
      )}

      <section className="space-y-4 lg:hidden">
        <details className={`overflow-hidden ${uiCardClass}`}>
          <summary className="flex cursor-pointer items-center justify-between px-5 py-4 text-sm font-semibold text-[color:var(--foreground)]">
            <span>Filters</span>
            <span className="text-xs font-medium text-[color:var(--muted-foreground)]">
              {activeFilterCount > 0
                ? `${activeFilterCount} active`
                : "Open panel"}
            </span>
          </summary>
          <div className="border-t border-[color:var(--border)] px-5 py-5">
            <ListingFilterForm
              idPrefix="mobile-listing-filter"
              pathname={pathname}
              filters={filters}
              townOptions={townOptions}
              showSubAreaFilter={showSubAreaFilter}
              subAreaDirectory={subAreaDirectory}
              saleType={queryOptions.saleType}
              townLockActive={townLockActive}
              lockedTown={lockedTown}
              clearTownHref={clearTownHref}
              clearAgentHref={clearAgentHref}
              clearTownRequested={
                getSearchValue(searchParams, "clearTown") === "1"
              }
            />
          </div>
        </details>
      </section>

      <section className="grid gap-5 lg:grid-cols-[290px_minmax(0,1fr)]">
        <aside
          className={`hidden h-fit p-5 lg:sticky lg:top-24 lg:block ${uiCardClass}`}
        >
          <div className="mb-4 space-y-1">
            <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
              Refine search
            </h2>
            <p className="text-sm text-[color:var(--muted-foreground)]">
              Keep filters focused on place, price, and practical fit.
            </p>
          </div>
          <ListingFilterForm
            idPrefix="desktop-listing-filter"
            pathname={pathname}
            filters={filters}
            townOptions={townOptions}
            showSubAreaFilter={showSubAreaFilter}
            subAreaDirectory={subAreaDirectory}
            saleType={queryOptions.saleType}
            townLockActive={townLockActive}
            lockedTown={lockedTown}
            clearTownHref={clearTownHref}
            clearAgentHref={clearAgentHref}
            clearTownRequested={
              getSearchValue(searchParams, "clearTown") === "1"
            }
          />
        </aside>

        <div className="space-y-4">
          <section className={`space-y-4 p-5 ${uiCardClass}`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted-foreground)]">
                  Results
                </p>
                <p className="text-sm font-medium text-[color:var(--foreground)]">
                  Live listings across Limpopo / Vhembe
                </p>
                <p className="text-xs text-[color:var(--muted-foreground)]">
                  v-property lists and forwards enquiries only. It does not act
                  as the estate agent.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-[color:var(--foreground)]">
                  {pagination.totalCount} listing
                  {pagination.totalCount === 1 ? "" : "s"} found
                </p>

                <form
                  action={pathname}
                  method="get"
                  className="flex flex-wrap items-center gap-2"
                >
                  {renderSortHiddenFields()}
                  <label htmlFor={sortSelectId} className="sr-only">
                    Sort results
                  </label>
                  <select
                    id={sortSelectId}
                    name="sort"
                    defaultValue={filters.sort}
                    className={uiInputClass}
                  >
                    <option value="newest">Newest</option>
                    <option value="priceAsc">Price: Low to High</option>
                    <option value="priceDesc">Price: High to Low</option>
                  </select>
                  <button type="submit" className={uiButtonSecondaryClass}>
                    Sort
                  </button>
                </form>
              </div>
            </div>
            {listings.length > 0 ? (
              <p className="mt-2 text-xs text-[color:var(--muted-foreground)]">
                Showing {listings.length} on this page
              </p>
            ) : null}

            {activeFilterLabels.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {activeFilterLabels.map((label) => (
                  <span
                    key={label}
                    className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-1 text-xs font-medium text-[color:var(--muted-foreground)]"
                  >
                    {label}
                  </span>
                ))}
              </div>
            )}
          </section>

          {listings.length === 0 ? (
            <section className={`border-dashed p-8 text-center ${uiCardClass}`}>
              <p className="font-serif text-lg font-medium text-[color:var(--foreground)]">
                {hasLoadError
                  ? "We could not load listings right now."
                  : "No listings matched these filters."}
              </p>
              <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
                {hasLoadError
                  ? "Please refresh and try again."
                  : "Try removing some filters or selecting another town."}
              </p>
            </section>
          ) : (
            <section className="grid auto-rows-fr gap-5 md:grid-cols-2 xl:grid-cols-2">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </section>
          )}

          <section
            className={`flex items-center justify-between p-4 ${uiCardClass}`}
          >
            {pagination.page > 1 ? (
              <Link
                href={buildPageHref(
                  pathname,
                  searchParams,
                  pagination.page - 1,
                )}
                className={uiButtonSecondaryClass}
              >
                Previous
              </Link>
            ) : (
              <span
                aria-disabled
                className="cursor-not-allowed rounded-md border border-[color:var(--border)] px-3 py-2 text-sm text-[color:var(--muted-foreground)] opacity-70"
              >
                Previous
              </span>
            )}

            <p className="text-sm text-[color:var(--muted-foreground)]">
              Page {pagination.page} of {pagination.totalPages}
            </p>

            {pagination.page < pagination.totalPages ? (
              <Link
                href={buildPageHref(
                  pathname,
                  searchParams,
                  pagination.page + 1,
                )}
                className={uiButtonSecondaryClass}
              >
                Next
              </Link>
            ) : (
              <span
                aria-disabled
                className="cursor-not-allowed rounded-md border border-[color:var(--border)] px-3 py-2 text-sm text-[color:var(--muted-foreground)] opacity-70"
              >
                Next
              </span>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
