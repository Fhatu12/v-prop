import { SectionCarousel } from "@/components/section-carousel";
import { uiCardClass, uiSectionCardClass } from "@/components/ui";
import { formatCurrency } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { developmentsImages } from "@/lib/section-images";

export default async function DevelopmentsPage() {
  const developments = await prisma.development
    .findMany({
      orderBy: {
        createdAt: "desc",
      },
    })
    .catch(() => []);

  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
          Developments
        </h1>
        <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
          New and planned residential and commercial development opportunities
          across Vhembe.
        </p>
      </section>
      <SectionCarousel images={developmentsImages} />

      {developments.length === 0 ? (
        <section className={`border-dashed p-8 text-center ${uiCardClass}`}>
          <p className="text-sm text-[color:var(--muted-foreground)]">
            No developments listed yet.
          </p>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {developments.map((development) => (
            <article key={development.id} className={`p-4 ${uiCardClass}`}>
              <h2 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
                {development.name}
              </h2>
              <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">
                {development.town}
                {development.area ? `, ${development.area}` : ""}
              </p>
              {development.priceFrom !== null ? (
                <p className="mt-3 text-sm font-semibold text-[var(--brand)]">
                  from {formatCurrency(development.priceFrom)}
                </p>
              ) : (
                <p className="mt-3 text-sm text-[color:var(--muted-foreground)]">
                  Price on request
                </p>
              )}
              <p className="mt-3 text-sm text-[color:var(--foreground)]">
                {development.description}
              </p>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
