import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { uiButtonPrimaryClass, uiSectionCardClass } from "@/components/ui";
import { getAuthenticatedAgentUser } from "@/lib/agent-auth-server";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "My Listings | Agent Portal",
  description: "Manage your own listing drafts and submissions.",
};

function formatIsoDate(value: Date | string) {
  return new Date(value).toISOString().slice(0, 10);
}

function formatNumberWithGrouping(value: number) {
  const [wholePart, decimalPart] = value.toString().split(".");
  const groupedWholePart = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimalPart ? `${groupedWholePart}.${decimalPart}` : groupedWholePart;
}

export default async function AgentListingsPage() {
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    redirect("/agent/login");
  }

  const listings = await prisma.listing
    .findMany({
      where: {
        agentId: user.agentId,
      },
      include: {
        location: true,
      },
      orderBy: {
        updatedAt: "desc",
      },
    })
    .catch(() => []);

  return (
    <section className={`space-y-4 ${uiSectionCardClass}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
          My listings
        </h2>
        <Link href="/agent/listings/new" className={uiButtonPrimaryClass}>
          New draft
        </Link>
      </div>

      {listings.length === 0 ? (
        <p className="text-sm text-[color:var(--muted-foreground)]">
          You have no listings yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-[color:var(--border)] text-[color:var(--muted-foreground)]">
                <th className="px-2 py-2 font-medium">Title</th>
                <th className="px-2 py-2 font-medium">Town</th>
                <th className="px-2 py-2 font-medium">Sale Type</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium">Updated</th>
                <th className="px-2 py-2 font-medium">Price</th>
                <th className="px-2 py-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((listing) => (
                <tr
                  key={listing.id}
                  className="border-b border-[color:var(--border)]"
                >
                  <td className="px-2 py-2">{listing.title}</td>
                  <td className="px-2 py-2">
                    {listing.location.town}, {listing.location.area}
                  </td>
                  <td className="px-2 py-2">{listing.saleType}</td>
                  <td className="px-2 py-2">{listing.status}</td>
                  <td className="px-2 py-2">
                    {formatIsoDate(listing.updatedAt)}
                  </td>
                  <td className="px-2 py-2">
                    R {formatNumberWithGrouping(listing.price)}
                  </td>
                  <td className="px-2 py-2">
                    <Link
                      href={`/agent/listings/${listing.id}`}
                      className="font-medium text-[color:var(--primary)]"
                    >
                      {listing.status === "DRAFT" ? "Edit" : "View"}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
