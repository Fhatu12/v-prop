import type { Metadata } from "next";
import Link from "next/link";
import { buildAreaPath, getVhembeTownDirectory } from "@/lib/listings";

export const metadata: Metadata = {
  title: "Areas | v-property",
  description:
    "Browse Vhembe towns and jump into for-sale and to-rent listings.",
};

export default async function AreasPage() {
  const towns = await getVhembeTownDirectory().catch(() => []);

  return (
    <main className="space-y-6">
      <section className="rounded-xl border border-[var(--border)] bg-white p-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-[var(--brand)]">
          Limpopo
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">
          Vhembe areas
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Browse towns in Vhembe and go directly to sale or rental stock.
        </p>
      </section>

      {towns.length === 0 ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">No towns available yet.</p>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {towns.map((town) => (
            <article
              key={town.townSlug}
              className="space-y-3 rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm"
            >
              <h2 className="text-lg font-semibold text-slate-900">
                {town.town}
              </h2>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={buildAreaPath("/for-sale", town)}
                  className="rounded-md bg-[var(--brand)] px-3 py-2 text-xs font-semibold text-white"
                >
                  For sale
                </Link>
                <Link
                  href={buildAreaPath("/to-rent", town)}
                  className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  To rent
                </Link>
                <Link
                  href={`/areas/${town.townSlug}`}
                  className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  Town directory
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
