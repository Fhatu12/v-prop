import Link from "next/link";

export default function NotFound() {
  return (
    <main className="rounded-xl border border-[var(--border)] bg-white p-8 text-center">
      <h1 className="text-2xl font-semibold text-slate-900">
        Listing not found
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        The listing may have been removed or the URL is invalid.
      </p>
      <Link
        href="/for-sale"
        className="mt-4 inline-block rounded-md bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white"
      >
        Browse listings
      </Link>
    </main>
  );
}
