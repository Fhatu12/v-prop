import type { Metadata } from "next";
import Link from "next/link";
import {
  uiButtonSecondaryClass,
  uiSectionCardClass,
} from "@/components/ui";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Lead Inbox | Admin",
  description: "Review inbound listing and general enquiries for beta follow-up.",
};

type LeadInboxEntry = {
  id: string;
  createdAt: Date;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  listing: {
    id: string;
    title: string;
    agent: {
      name: string;
      email: string;
      agencyName: string;
    };
  } | null;
};

function formatTimestamp(value: Date | string): string {
  return new Date(value).toLocaleString();
}

function formatOptionalMessage(message: string): string {
  const trimmed = message.trim();
  return trimmed || "No message provided.";
}

export default async function AdminLeadsPage() {
  const leads = (await prisma.lead.findMany({
    orderBy: {
      createdAt: "desc",
    },
    take: 100,
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          agent: {
            select: {
              name: true,
              email: true,
              agencyName: true,
            },
          },
        },
      },
    },
  })) as LeadInboxEntry[];

  const emailMode =
    process.env.EMAIL_MODE?.trim().toLowerCase() === "resend"
      ? "resend"
      : "log";

  return (
    <section className={`space-y-4 ${uiSectionCardClass}`}>
      <div className="space-y-1">
        <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
          Lead inbox
        </h2>
        <p className="text-sm text-[color:var(--muted-foreground)]">
          Showing the latest 100 enquiries stored by the public contact flow.
        </p>
      </div>

      <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--muted)] p-4 text-sm text-[color:var(--foreground)]">
        <p>
          Email mode: <span className="font-semibold uppercase">{emailMode}</span>
        </p>
        <p className="mt-1 text-[color:var(--muted-foreground)]">
          Use this inbox as the operational fallback during private beta if
          notification delivery is in log mode or an outbound email fails.
        </p>
      </div>

      {leads.length === 0 ? (
        <p className="text-sm text-[color:var(--muted-foreground)]">
          No enquiries have been received yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead>
              <tr className="border-b border-[color:var(--border)] text-[color:var(--muted-foreground)]">
                <th className="px-2 py-2 font-medium">Received</th>
                <th className="px-2 py-2 font-medium">Type</th>
                <th className="px-2 py-2 font-medium">Lead</th>
                <th className="px-2 py-2 font-medium">Listing / Routing</th>
                <th className="px-2 py-2 font-medium">Message</th>
                <th className="px-2 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => {
                const isListingLead = Boolean(lead.listing);
                const listingTitle = lead.listing?.title || "General enquiry";
                const agentLabel = lead.listing?.agent
                  ? `${lead.listing.agent.name} (${lead.listing.agent.agencyName})`
                  : "Admin follow-up";

                return (
                  <tr
                    key={lead.id}
                    className="border-b border-[color:var(--border)] align-top"
                  >
                    <td className="px-2 py-2 whitespace-nowrap">
                      {formatTimestamp(lead.createdAt)}
                    </td>
                    <td className="px-2 py-2">
                      <span className="rounded-full border border-[color:var(--border)] bg-[color:var(--muted)] px-2.5 py-1 text-xs font-semibold text-[color:var(--foreground)]">
                        {isListingLead ? "Listing enquiry" : "General enquiry"}
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <div className="font-medium text-[color:var(--foreground)]">
                        {lead.name}
                      </div>
                      <div className="mt-1">
                        <a
                          href={`tel:${lead.phone}`}
                          className="text-[color:var(--primary)]"
                        >
                          {lead.phone}
                        </a>
                      </div>
                      <div className="mt-1 text-[color:var(--muted-foreground)]">
                        {lead.email ? (
                          <a
                            href={`mailto:${lead.email}`}
                            className="text-[color:var(--primary)]"
                          >
                            {lead.email}
                          </a>
                        ) : (
                          "No email provided"
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      <div className="font-medium text-[color:var(--foreground)]">
                        {listingTitle}
                      </div>
                      {lead.listing ? (
                        <>
                          <div className="mt-1 text-[color:var(--muted-foreground)]">
                            Ref: {lead.listing.id.slice(0, 8).toUpperCase()}
                          </div>
                          <div className="mt-1 text-[color:var(--muted-foreground)]">
                            {agentLabel}
                          </div>
                          <div className="mt-1 text-[color:var(--muted-foreground)]">
                            {lead.listing.agent.email}
                          </div>
                        </>
                      ) : (
                        <div className="mt-1 text-[color:var(--muted-foreground)]">
                          Route to the beta operations/admin inbox.
                        </div>
                      )}
                    </td>
                    <td className="px-2 py-2">
                      <p className="max-w-xl whitespace-pre-line text-[color:var(--foreground)]">
                        {formatOptionalMessage(lead.message)}
                      </p>
                    </td>
                    <td className="px-2 py-2">
                      <div className="flex flex-col items-start gap-2">
                        {lead.listing ? (
                          <>
                            <Link
                              href={`/admin/listings/${lead.listing.id}`}
                              className={uiButtonSecondaryClass}
                            >
                              Admin listing
                            </Link>
                            <Link
                              href={`/listing/${lead.listing.id}`}
                              className={uiButtonSecondaryClass}
                            >
                              Public listing
                            </Link>
                          </>
                        ) : null}
                        <a
                          href={`tel:${lead.phone}`}
                          className={uiButtonSecondaryClass}
                        >
                          Call lead
                        </a>
                        {lead.email ? (
                          <a
                            href={`mailto:${lead.email}`}
                            className={uiButtonSecondaryClass}
                          >
                            Email lead
                          </a>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
