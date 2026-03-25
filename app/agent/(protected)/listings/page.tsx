import type { Metadata } from "next";
import { ListingStatus } from "@prisma/client";
import Link from "next/link";
import { redirect } from "next/navigation";
import { uiButtonPrimaryClass, uiSectionCardClass } from "@/components/ui";
import { getAuthenticatedAgentUser } from "@/lib/agent-auth-server";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "My Listings | Agent Portal",
  description: "Manage your own listing drafts and submissions.",
};

function getStatusPillClass(status: string): string {
  if (status === "PENDING_REVIEW") {
    return "border-amber-500/40 bg-amber-500/10 text-amber-700";
  }
  if (status === "ACTIVE") {
    return "border-emerald-500/40 bg-emerald-500/10 text-emerald-700";
  }
  if (status === "DRAFT") {
    return "border-slate-500/40 bg-slate-500/10 text-slate-700";
  }
  if (status === "REJECTED") {
    return "border-red-500/40 bg-red-500/10 text-red-700";
  }
  if (status === "SOLD" || status === "RENTED") {
    return "border-sky-500/40 bg-sky-500/10 text-sky-700";
  }

  return "border-[color:var(--border)] bg-[color:var(--muted)] text-[color:var(--foreground)]";
}

function getStatusLabel(status: string): string {
  if (status === "DRAFT") {
    return "Draft";
  }
  if (status === "PENDING_REVIEW") {
    return "Pending review";
  }
  if (status === "ACTIVE") {
    return "Approved";
  }
  if (status === "REJECTED") {
    return "Rejected";
  }
  if (status === "SOLD") {
    return "Sold";
  }
  if (status === "RENTED") {
    return "Rented";
  }

  return status;
}

function formatIsoDate(value: Date | string) {
  return new Date(value).toISOString().slice(0, 10);
}

function formatLocationSummary(location: {
  localMunicipality: string | null;
  town: string;
  area: string;
  subArea: string | null;
}) {
  return [
    location.localMunicipality,
    location.town,
    location.area,
    location.subArea,
  ]
    .filter((part) => Boolean(part && part.trim()))
    .join(", ");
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
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-[color:var(--border)] text-[color:var(--muted-foreground)]">
                <th className="px-2 py-2 font-medium">Title</th>
                <th className="px-2 py-2 font-medium">Location</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium">Created</th>
                <th className="px-2 py-2 font-medium">Updated</th>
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
                    {formatLocationSummary(listing.location)}
                  </td>
                  <td className="px-2 py-2 align-top">
                    <span
                      className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusPillClass(
                        listing.status,
                      )}`}
                    >
                      {getStatusLabel(listing.status)}
                    </span>
                  </td>
                  <td className="px-2 py-2">
                    {formatIsoDate(listing.createdAt)}
                  </td>
                  <td className="px-2 py-2">
                    {formatIsoDate(listing.updatedAt)}
                  </td>
                  <td className="px-2 py-2 align-top">
                    <Link
                      href={`/agent/listings/${listing.id}`}
                      className="font-medium text-[color:var(--primary)]"
                    >
                      {listing.status === "DRAFT" ? "Edit" : "View"}
                    </Link>
                    {listing.status === ListingStatus.ACTIVE &&
                    listing.publishedAt ? (
                      <>
                        {" "}
                        <Link
                          href={`/listing/${listing.id}`}
                          className="font-medium text-[color:var(--primary)]"
                        >
                          Public
                        </Link>
                      </>
                    ) : null}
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
