import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  uiButtonPrimaryClass,
  uiButtonSecondaryClass,
  uiCardClass,
  uiSectionCardClass,
} from "@/components/ui";
import {
  getVhembeTownDirectoryByLocalMunicipality,
  resolveVhembeLocalMunicipalityBySlug,
} from "@/lib/listings";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

type PageProps = {
  params:
    | Promise<{ localMunicipality: string }>
    | { localMunicipality: string };
};

function formatLocalMunicipalityLabel(localMunicipality: string): string {
  return localMunicipality
    .split("-")
    .filter(Boolean)
    .map(
      (segment) =>
        segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase(),
    )
    .join(" ");
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { localMunicipality } = await params;
  const municipality =
    await resolveVhembeLocalMunicipalityBySlug(localMunicipality);

  if (!municipality) {
    return {
      title: "Municipality Areas | v-property",
      description: "Browse town-level areas within Vhembe municipalities.",
      alternates: {
        canonical: `${siteUrl}/areas/limpopo/vhembe/${localMunicipality}`,
      },
    };
  }

  const label = formatLocalMunicipalityLabel(municipality.localMunicipality);
  return {
    title: `${label} Areas | v-property`,
    description: `Explore towns and listing counts in ${label}, Vhembe.`,
    alternates: {
      canonical: `${siteUrl}/areas/limpopo/vhembe/${municipality.localMunicipalitySlug}`,
    },
  };
}

export default async function LocalMunicipalityAreasPage({
  params,
}: PageProps) {
  const { localMunicipality } = await params;
  const [municipality, towns] = await Promise.all([
    resolveVhembeLocalMunicipalityBySlug(localMunicipality),
    getVhembeTownDirectoryByLocalMunicipality(localMunicipality),
  ]);

  if (!municipality) {
    notFound();
  }

  const municipalityLabel = formatLocalMunicipalityLabel(
    municipality.localMunicipality,
  );

  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
          Limpopo - Vhembe - {municipalityLabel}
        </h1>
        <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
          Browse towns in this local municipality.
        </p>
      </section>

      {towns.length === 0 ? (
        <section className={`border-dashed p-8 text-center ${uiCardClass}`}>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            No towns available yet.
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
              <p className="text-sm text-[color:var(--muted-foreground)]">
                {town.listingCount} listing{town.listingCount === 1 ? "" : "s"}
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/areas/limpopo/vhembe/${town.localMunicipalitySlug}/${town.townSlug}`}
                  className={uiButtonSecondaryClass}
                >
                  Town directory
                </Link>
                <Link
                  href={`/for-sale/limpopo/vhembe/${town.localMunicipalitySlug}/${town.townSlug}`}
                  className={uiButtonPrimaryClass}
                >
                  For sale
                </Link>
                <Link
                  href={`/to-rent/limpopo/vhembe/${town.localMunicipalitySlug}/${town.townSlug}`}
                  className={uiButtonSecondaryClass}
                >
                  To rent
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
