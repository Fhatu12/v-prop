export const listingFreshnessWindowDays = 14;

const freshnessWindowMs =
  listingFreshnessWindowDays * 24 * 60 * 60 * 1000;

type ListingFreshnessInput = {
  updatedAt: Date | string;
  publishedAt?: Date | string | null;
  now?: Date;
};

function toTimestamp(value: Date | string | null | undefined): number | null {
  if (!value) {
    return null;
  }

  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? null : timestamp;
}

export function formatListingIsoDate(value: Date | string): string {
  return new Date(value).toISOString().slice(0, 10);
}

export function getListingLastConfirmedAt(
  input: ListingFreshnessInput,
): Date {
  const updatedAtMs = toTimestamp(input.updatedAt) ?? 0;
  const publishedAtMs = toTimestamp(input.publishedAt);
  const lastConfirmedAtMs = Math.max(updatedAtMs, publishedAtMs ?? 0);

  return new Date(lastConfirmedAtMs);
}

export function getListingFreshnessState(input: ListingFreshnessInput): {
  freshnessWindowDays: number;
  isStale: boolean;
  label: "Fresh" | "Needs refresh";
  helperText: string;
  lastConfirmedAt: Date;
} {
  const nowMs = input.now?.getTime() ?? Date.now();
  const lastConfirmedAt = getListingLastConfirmedAt(input);
  const ageMs = Math.max(0, nowMs - lastConfirmedAt.getTime());
  const isStale = ageMs > freshnessWindowMs;

  return {
    freshnessWindowDays: listingFreshnessWindowDays,
    isStale,
    label: isStale ? "Needs refresh" : "Fresh",
    helperText: isStale
      ? `This listing is still live on v-property, but it has not been updated or reconfirmed in the last ${listingFreshnessWindowDays} days.`
      : `This listing was updated or reconfirmed within the last ${listingFreshnessWindowDays} days.`,
    lastConfirmedAt,
  };
}
