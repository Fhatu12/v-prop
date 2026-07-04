import Image from "next/image";
import Link from "next/link";
import {
  uiButtonSecondaryClass,
  uiCardClass,
  uiSectionCardClass,
} from "@/components/ui";
import { toDisplayImageUrl } from "@/lib/format";
import { buildPublicLiveListingWhere } from "@/lib/listings";
import { prisma } from "@/lib/prisma";

export default async function EstateAgentsPage() {
  const agents = await prisma.agent
    .findMany({
      where: {
        ppraVerifiedAt: {
          not: null,
        },
        listings: {
          some: buildPublicLiveListingWhere(),
        },
      },
      include: {
        listings: {
          where: buildPublicLiveListingWhere(),
          select: {
            id: true,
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
      <section className={`p-5 ${uiCardClass}`}>
        Unable to load agents at the moment. Please try again.
      </section>
    );
  }

  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
          Verified listing practitioners
        </h1>
        <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
          Contact verified practitioners whose listings are live on the
          v-property portal. v-property forwards enquiries only and does not act
          on either party&apos;s behalf.
        </p>
      </section>

      {agents.length === 0 ? (
        <section className={`border-dashed p-8 text-center ${uiCardClass}`}>
          <p className="font-serif text-lg font-medium text-[color:var(--foreground)]">
            No agents listed yet.
          </p>
          <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
            Verified live practitioners will appear here once launch-eligible
            listings are published.
          </p>
        </section>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => (
            <article key={agent.id} className={`p-4 ${uiCardClass}`}>
              {(() => {
                const avatarSrc = toDisplayImageUrl(agent.avatarUrl);
                const usePlainImageTag = avatarSrc.includes("api.dicebear.com");

                return (
                  <div className="relative mb-3 h-16 w-16 overflow-hidden rounded-full border border-[color:var(--border)]">
                    {usePlainImageTag ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatarSrc}
                        alt={agent.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Image
                        src={avatarSrc}
                        alt={agent.name}
                        fill
                        unoptimized={avatarSrc.endsWith(".svg")}
                        sizes="64px"
                        className="object-cover"
                      />
                    )}
                  </div>
                );
              })()}
              <h2 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
                {agent.name}
              </h2>
              <p className="text-sm font-medium text-[var(--brand)]">
                {agent.agencyName}
              </p>
              <p className="mt-3 text-sm text-[color:var(--foreground)]">
                {agent.phone}
              </p>
              <p className="text-sm text-[color:var(--foreground)]">
                {agent.email}
              </p>
              <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[color:var(--muted-foreground)]">
                {agent.listings.length} live portal listing
                {agent.listings.length === 1 ? "" : "s"}
              </p>
              <Link
                href={`/for-sale?agentId=${agent.id}`}
                className={`mt-3 ${uiButtonSecondaryClass}`}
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
