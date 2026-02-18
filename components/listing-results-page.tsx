import Link from "next/link";
import { ListingCard } from "@/components/listing-card";
import {
  buildPageHref,
  getListingResults,
  getTownOptions,
  type ListingQueryOptions,
  type RouteSearchParams,
} from "@/lib/listings";

type ListingResultsPageProps = {
  pathname: string;
  title: string;
  subtitle: string;
  queryOptions: ListingQueryOptions;
  searchParams: RouteSearchParams;
  lockedTown?: string;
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
}: ListingResultsPageProps) {
  const [result, townOptions] = await Promise.all([
    getListingResults(queryOptions, searchParams).catch(() => null),
    getTownOptions().catch(() => []),
  ]);

  if (!result) {
    return (
      <section className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
        We could not load listings right now. Please refresh and try again.
      </section>
    );
  }

  const { listings, pagination, filters } = result;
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
    clearTown: "1",
    page: undefined,
  });

  return (
    <main className="space-y-6">
      <section className="rounded-xl border border-[var(--border)] bg-white p-5">
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
      </section>

      <section className="grid gap-5 lg:grid-cols-[270px_1fr]">
        <aside className="h-fit rounded-xl border border-[var(--border)] bg-white p-4">
          <h2 className="text-base font-semibold text-slate-900">Filters</h2>
          <form action={pathname} method="get" className="mt-4 space-y-3">
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Keyword</span>
              <input
                type="text"
                name="q"
                maxLength={120}
                defaultValue={filters.q ?? ""}
                placeholder="Title, description, address"
                className="w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </label>

            {townLockActive ? (
              <div className="space-y-2 rounded-md border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-sm font-medium text-emerald-800">
                  Town locked: {lockedTown}
                </p>
                <input type="hidden" name="town" value={lockedTown} />
                <Link
                  href={clearTownHref}
                  className="text-xs font-medium text-emerald-700 underline"
                >
                  Clear town lock
                </Link>
              </div>
            ) : (
              <label className="block space-y-1 text-sm">
                <span className="font-medium text-slate-700">Town</span>
                <select
                  name="town"
                  defaultValue={filters.town ?? ""}
                  className="w-full rounded-md border border-slate-300 px-3 py-2"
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

            <div className="space-y-1">
              <span className="text-sm font-medium text-slate-700">
                Price range (ZAR)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  name="minPrice"
                  min={0}
                  defaultValue={filters.minPrice ?? ""}
                  placeholder="Min"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  name="maxPrice"
                  min={0}
                  defaultValue={filters.maxPrice ?? ""}
                  placeholder="Max"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">
                Bedrooms (minimum)
              </span>
              <input
                type="number"
                name="bedrooms"
                min={0}
                defaultValue={filters.bedrooms ?? ""}
                className="w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Property type</span>
              <input
                type="text"
                name="propertyType"
                defaultValue={filters.propertyType ?? ""}
                className="w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </label>

            <input type="hidden" name="sort" value={filters.sort} />
            {filters.agentId && (
              <input type="hidden" name="agentId" value={filters.agentId} />
            )}
            {getSearchValue(searchParams, "clearTown") === "1" && (
              <input type="hidden" name="clearTown" value="1" />
            )}

            {filters.agentId && (
              <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                Agent filter is applied.{" "}
                <Link href={clearAgentHref} className="font-medium underline">
                  Clear
                </Link>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="rounded-md bg-[var(--brand)] px-3 py-2 text-sm font-semibold text-white"
              >
                Apply
              </button>
              <Link
                href={pathname}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
              >
                Reset
              </Link>
            </div>
          </form>
        </aside>

        <div className="space-y-4">
          <section className="rounded-xl border border-[var(--border)] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-700">
                {pagination.totalCount} listing
                {pagination.totalCount === 1 ? "" : "s"} found
              </p>

              <form action={pathname} method="get" className="flex gap-2">
                {filters.town && (
                  <input type="hidden" name="town" value={filters.town} />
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
                {filters.q && (
                  <input type="hidden" name="q" value={filters.q} />
                )}
                {filters.agentId && (
                  <input type="hidden" name="agentId" value={filters.agentId} />
                )}
                {getSearchValue(searchParams, "clearTown") === "1" && (
                  <input type="hidden" name="clearTown" value="1" />
                )}

                <select
                  name="sort"
                  defaultValue={filters.sort}
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="newest">Newest</option>
                  <option value="priceAsc">Price: Low to High</option>
                  <option value="priceDesc">Price: High to Low</option>
                </select>
                <button
                  type="submit"
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
                >
                  Sort
                </button>
              </form>
            </div>

            {activeFilterLabels.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {activeFilterLabels.map((label) => (
                  <span
                    key={label}
                    className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700"
                  >
                    {label}
                  </span>
                ))}
              </div>
            )}
          </section>

          {listings.length === 0 ? (
            <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-lg font-medium text-slate-800">
                No listings matched these filters.
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Try removing some filters or selecting another town.
              </p>
            </section>
          ) : (
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </section>
          )}

          <section className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-white p-4">
            {pagination.page > 1 ? (
              <Link
                href={buildPageHref(
                  pathname,
                  searchParams,
                  pagination.page - 1,
                )}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Previous
              </Link>
            ) : (
              <span
                aria-disabled
                className="cursor-not-allowed rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-400"
              >
                Previous
              </span>
            )}

            <p className="text-sm text-slate-600">
              Page {pagination.page} of {pagination.totalPages}
            </p>

            {pagination.page < pagination.totalPages ? (
              <Link
                href={buildPageHref(
                  pathname,
                  searchParams,
                  pagination.page + 1,
                )}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Next
              </Link>
            ) : (
              <span
                aria-disabled
                className="cursor-not-allowed rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-400"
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
