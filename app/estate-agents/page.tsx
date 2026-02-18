import Image from "next/image";
import Link from "next/link";
import { toDisplayImageUrl } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function EstateAgentsPage() {
  const agents = await prisma.agent
    .findMany({
      include: {
        _count: {
          select: {
            listings: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    })
    .catch(() => null);

  if (!agents) {
    return (
      <section className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
        Unable to load agents at the moment. Please try again.
      </section>
    );
  }

  return (
    <main className="space-y-6">
      <section className="rounded-xl border border-[var(--border)] bg-white p-6">
        <h1 className="text-2xl font-semibold text-slate-900">Estate Agents</h1>
        <p className="mt-2 text-sm text-slate-600">
          Contact local Vhembe agencies listed on v-property.
        </p>
      </section>

      {agents.length === 0 ? (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-lg font-medium text-slate-800">
            No agents listed yet.
          </p>
          <p className="mt-2 text-sm text-slate-600">
            Seed data or add agents in the database to populate this page.
          </p>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => (
            <article
              key={agent.id}
              className="rounded-xl border border-[var(--border)] bg-white p-4 shadow-sm"
            >
              <div className="relative mb-3 h-16 w-16 overflow-hidden rounded-full border border-slate-200">
                <Image
                  src={toDisplayImageUrl(agent.avatarUrl)}
                  alt={agent.name}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">
                {agent.name}
              </h2>
              <p className="text-sm font-medium text-[var(--brand)]">
                {agent.agencyName}
              </p>
              <p className="mt-3 text-sm text-slate-700">{agent.phone}</p>
              <p className="text-sm text-slate-700">{agent.email}</p>
              <p className="mt-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                {agent._count.listings} active and historical listings
              </p>
              <Link
                href={`/for-sale?agentId=${agent.id}`}
                className="mt-3 inline-flex rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                View listings
              </Link>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
