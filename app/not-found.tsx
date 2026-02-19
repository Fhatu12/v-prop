import Link from "next/link";
import { uiButtonPrimaryClass, uiCardClass } from "@/components/ui";

export default function NotFound() {
  return (
    <main className={`p-8 text-center ${uiCardClass}`}>
      <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
        Listing not found
      </h1>
      <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
        The listing may have been removed or the URL is invalid.
      </p>
      <Link
        href="/for-sale"
        className={`mt-4 inline-flex ${uiButtonPrimaryClass}`}
      >
        Browse listings
      </Link>
    </main>
  );
}
