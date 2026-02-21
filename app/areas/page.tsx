import type { Metadata } from "next";
import Link from "next/link";
import { SectionCarousel } from "@/components/section-carousel";
import {
  uiButtonPrimaryClass,
  uiButtonSecondaryClass,
  uiCardClass,
  uiSectionCardClass,
} from "@/components/ui";
import { buildAreaPath, getVhembeTownDirectory } from "@/lib/listings";
import { areasImages } from "@/lib/section-images";

export const metadata: Metadata = {
  title: "Areas | v-property",
  description:
    "Browse Vhembe towns and jump into for-sale and to-rent listings.",
};

export default async function AreasPage() {
  const towns = await getVhembeTownDirectory().catch(() => []);

  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <h1 className="font-serif mt-1 text-2xl font-semibold text-[color:var(--foreground)]">
          Vhembe areas (by Local Municipality)
        </h1>
        <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
          This is the recommended way to browse.
        </p>
        <div className="mt-4">
          <Link href="/areas/limpopo/vhembe" className={uiButtonPrimaryClass}>
            Browse municipalities
          </Link>
        </div>
      </section>
      <SectionCarousel images={areasImages} />

      <section className={uiSectionCardClass}>
        <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
          Quick links (legacy town list)
        </h2>
        <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
          Town-first shortcuts remain available for compatibility.
        </p>
      </section>

      {towns.length === 0 ? (
        <section className={`border-dashed p-8 text-center ${uiCardClass}`}>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            No quick links available yet.
          </p>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {towns.map((town) => (
            <article
              key={town.townSlug}
              className={`space-y-3 ${uiSectionCardClass}`}
            >
              <h2 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
                {town.town}
              </h2>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={buildAreaPath("/for-sale", town)}
                  className={uiButtonPrimaryClass}
                >
                  For sale
                </Link>
                <Link
                  href={buildAreaPath("/to-rent", town)}
                  className={uiButtonSecondaryClass}
                >
                  To rent
                </Link>
                <Link
                  href={`/areas/${town.townSlug}`}
                  className={uiButtonSecondaryClass}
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
