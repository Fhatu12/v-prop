import type { Metadata } from "next";
import Link from "next/link";
import {
  uiButtonSecondaryClass,
  uiCardClass,
  uiSectionCardClass,
} from "@/components/ui";
import { getVhembeLocalMunicipalityDirectory } from "@/lib/listings";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Vhembe Local Municipalities | v-property",
    description:
      "Browse Vhembe local municipalities and drill into town-level area directories.",
    alternates: {
      canonical: `${siteUrl}/areas/limpopo/vhembe`,
    },
  };
}

function formatLocalMunicipalityLabel(localMunicipality: string): string {
  if (localMunicipality.includes(" ")) {
    return localMunicipality;
  }

  return localMunicipality
    .split("-")
    .filter(Boolean)
    .map(
      (segment) =>
        segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase(),
    )
    .join(" ");
}

export default async function VhembeLocalMunicipalitiesPage() {
  const municipalities = await getVhembeLocalMunicipalityDirectory().catch(
    () => [],
  );

  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <h1 className="font-serif mt-1 text-2xl font-semibold text-[color:var(--foreground)]">
          Limpopo - Vhembe local municipalities
        </h1>
        <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
          Browse municipality directories and jump into town-level stock.
        </p>
      </section>

      {municipalities.length === 0 ? (
        <section className={`border-dashed p-8 text-center ${uiCardClass}`}>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            No local municipalities available yet.
          </p>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {municipalities.map((entry) => (
            <article
              key={entry.localMunicipalitySlug}
              className={`space-y-3 ${uiSectionCardClass}`}
            >
              <h2 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
                {formatLocalMunicipalityLabel(entry.localMunicipality)}
              </h2>
              <p className="text-sm text-[color:var(--muted-foreground)]">
                {entry.townCount} town{entry.townCount === 1 ? "" : "s"} •{" "}
                {entry.listingCount} listing
                {entry.listingCount === 1 ? "" : "s"}
              </p>
              <Link
                href={`/areas/limpopo/vhembe/${entry.localMunicipalitySlug}`}
                className={uiButtonSecondaryClass}
              >
                View towns
              </Link>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
