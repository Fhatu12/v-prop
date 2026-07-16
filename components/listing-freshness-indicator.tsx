type ListingFreshnessIndicatorProps = {
  isStale: boolean;
  text?: string;
  variant?: "inline" | "pill";
};

export function ListingFreshnessIndicator({
  isStale,
  text,
  variant = "inline",
}: ListingFreshnessIndicatorProps) {
  const resolvedText =
    text || (isStale ? "Needs reconfirmation" : "Updated recently");

  if (variant === "pill") {
    return (
      <span
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
          isStale
            ? "border-amber-600/25 bg-amber-500/10 text-amber-800"
            : "border-emerald-700/20 bg-emerald-600/10 text-emerald-800"
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${
            isStale ? "bg-amber-700" : "bg-emerald-700"
          }`}
        />
        {resolvedText}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-2 text-xs font-medium ${
        isStale ? "text-amber-800" : "text-emerald-800"
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${
          isStale ? "bg-amber-700" : "bg-emerald-700"
        }`}
      />
      {resolvedText}
    </span>
  );
}
