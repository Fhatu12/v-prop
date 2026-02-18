import { formatCurrency } from "@/lib/format";
import { prisma } from "@/lib/prisma";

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
      <section className="rounded-xl border border-[var(--border)] bg-white p-6">
        <h1 className="text-2xl font-semibold text-slate-900">Developments</h1>
        <p className="mt-2 text-sm text-slate-600">
          New and planned residential and commercial development opportunities
          across Vhembe.
        </p>
      </section>

      {developments.length === 0 ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">No developments listed yet.</p>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {developments.map((development) => (
            <article
              key={development.id}
              className="rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm"
            >
              <h2 className="text-lg font-semibold text-slate-900">
                {development.name}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {development.town}
                {development.area ? `, ${development.area}` : ""}
              </p>
              {development.priceFrom !== null ? (
                <p className="mt-3 text-sm font-semibold text-[var(--brand)]">
                  from {formatCurrency(development.priceFrom)}
                </p>
              ) : (
                <p className="mt-3 text-sm text-slate-500">Price on request</p>
              )}
              <p className="mt-3 text-sm text-slate-700">
                {development.description}
              </p>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
