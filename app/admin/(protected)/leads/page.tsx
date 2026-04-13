import type { Metadata } from "next";
import Link from "next/link";
import {
  markLeadActioned,
  resolveSupportLead,
} from "@/app/admin/(protected)/leads/actions";
import {
  uiButtonPrimaryClass,
  uiButtonSecondaryClass,
  uiCardClass,
  uiSectionCardClass,
} from "@/components/ui";
import { getAdminCsrfTokenFromCookie } from "@/lib/admin-auth-server";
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

type LeadOperationAudit = {
  entityId: string | null;
  action: "LEAD_ACTIONED" | "SUPPORT_RESOLVED";
  createdAt: Date;
};

type LeadInboxStatus =
  | {
      label: "New lead";
      summaryLabel: "New listing leads";
      className: string;
      handledAt: null;
      canMarkActioned: true;
      canResolveSupport: false;
    }
  | {
      label: "Actioned";
      summaryLabel: "Actioned listing leads";
      className: string;
      handledAt: Date;
      canMarkActioned: false;
      canResolveSupport: false;
    }
  | {
      label: "Open support";
      summaryLabel: "Open support enquiries";
      className: string;
      handledAt: null;
      canMarkActioned: false;
      canResolveSupport: true;
    }
  | {
      label: "Resolved";
      summaryLabel: "Resolved support enquiries";
      className: string;
      handledAt: Date;
      canMarkActioned: false;
      canResolveSupport: false;
    };

type PageProps = {
  searchParams?:
    | Promise<Record<string, string | string[] | undefined>>
    | Record<string, string | string[] | undefined>;
};

function formatTimestamp(value: Date | string): string {
  return new Date(value).toLocaleString();
}

function formatOptionalMessage(message: string): string {
  const trimmed = message.trim();
  return trimmed || "No message provided.";
}

function getSingleSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function getStatusMessage(
  successCode: string | undefined,
  errorCode: string | undefined,
): { text: string; className: string } | null {
  if (successCode === "lead_actioned") {
    return {
      text: "Listing enquiry marked as actioned.",
      className: "text-[color:var(--accent-foreground)]",
    };
  }
  if (successCode === "support_resolved") {
    return {
      text: "General enquiry marked as resolved.",
      className: "text-[color:var(--accent-foreground)]",
    };
  }
  if (errorCode === "invalid_lead") {
    return {
      text: "Lead identifier is invalid.",
      className: "text-[color:var(--danger)]",
    };
  }
  if (errorCode === "lead_not_found") {
    return {
      text: "Lead could not be found.",
      className: "text-[color:var(--danger)]",
    };
  }
  if (errorCode === "invalid_lead_type") {
    return {
      text: "That action is not available for this enquiry type.",
      className: "text-[color:var(--danger)]",
    };
  }
  if (errorCode === "unauthorized") {
    return {
      text: "Session check failed. Refresh and try again.",
      className: "text-[color:var(--danger)]",
    };
  }

  return null;
}

function getLeadStatus(
  lead: LeadInboxEntry,
  latestLeadAudit: LeadOperationAudit | undefined,
): LeadInboxStatus {
  if (lead.listing) {
    if (latestLeadAudit?.action === "LEAD_ACTIONED") {
      return {
        label: "Actioned",
        summaryLabel: "Actioned listing leads",
        className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700",
        handledAt: latestLeadAudit.createdAt,
        canMarkActioned: false,
        canResolveSupport: false,
      };
    }

    return {
      label: "New lead",
      summaryLabel: "New listing leads",
      className: "border-amber-500/40 bg-amber-500/10 text-amber-700",
      handledAt: null,
      canMarkActioned: true,
      canResolveSupport: false,
    };
  }

  if (latestLeadAudit?.action === "SUPPORT_RESOLVED") {
    return {
      label: "Resolved",
      summaryLabel: "Resolved support enquiries",
      className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700",
      handledAt: latestLeadAudit.createdAt,
      canMarkActioned: false,
      canResolveSupport: false,
    };
  }

  return {
    label: "Open support",
    summaryLabel: "Open support enquiries",
    className: "border-sky-500/40 bg-sky-500/10 text-sky-700",
    handledAt: null,
    canMarkActioned: false,
    canResolveSupport: true,
  };
}

export default async function AdminLeadsPage({ searchParams }: PageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const successCode = getSingleSearchParam(resolvedSearchParams.success);
  const errorCode = getSingleSearchParam(resolvedSearchParams.error);
  const statusMessage = getStatusMessage(successCode, errorCode);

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
  const leadIds = leads.map((lead) => lead.id);
  const leadAudits = leadIds.length
    ? ((await prisma.auditLog.findMany({
        where: {
          entityType: "LEAD",
          entityId: {
            in: leadIds,
          },
          action: {
            in: ["LEAD_ACTIONED", "SUPPORT_RESOLVED"],
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          entityId: true,
          action: true,
          createdAt: true,
        },
      })) as LeadOperationAudit[])
    : [];
  const latestLeadAudits = new Map<string, LeadOperationAudit>();
  for (const audit of leadAudits) {
    if (audit.entityId && !latestLeadAudits.has(audit.entityId)) {
      latestLeadAudits.set(audit.entityId, audit);
    }
  }
  const leadMetrics = {
    newListingLeads: 0,
    actionedListingLeads: 0,
    openSupportEnquiries: 0,
    resolvedSupportEnquiries: 0,
  };
  for (const lead of leads) {
    const status = getLeadStatus(lead, latestLeadAudits.get(lead.id));
    if (status.summaryLabel === "New listing leads") {
      leadMetrics.newListingLeads += 1;
    } else if (status.summaryLabel === "Actioned listing leads") {
      leadMetrics.actionedListingLeads += 1;
    } else if (status.summaryLabel === "Open support enquiries") {
      leadMetrics.openSupportEnquiries += 1;
    } else {
      leadMetrics.resolvedSupportEnquiries += 1;
    }
  }
  const csrfToken = await getAdminCsrfTokenFromCookie();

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

      {statusMessage ? (
        <p className={`text-sm ${statusMessage.className}`}>
          {statusMessage.text}
        </p>
      ) : null}

      <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--muted)] p-4 text-sm text-[color:var(--foreground)]">
        <p>
          Email mode: <span className="font-semibold uppercase">{emailMode}</span>
        </p>
        <p className="mt-1 text-[color:var(--muted-foreground)]">
          Use this inbox as the operational fallback during private beta if
          notification delivery is in log mode or an outbound email fails.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className={`p-4 ${uiCardClass}`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            New listing leads
          </p>
          <p className="mt-1 text-2xl font-semibold text-[color:var(--foreground)]">
            {leadMetrics.newListingLeads}
          </p>
        </article>
        <article className={`p-4 ${uiCardClass}`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Actioned listing leads
          </p>
          <p className="mt-1 text-2xl font-semibold text-[color:var(--foreground)]">
            {leadMetrics.actionedListingLeads}
          </p>
        </article>
        <article className={`p-4 ${uiCardClass}`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Open support enquiries
          </p>
          <p className="mt-1 text-2xl font-semibold text-[color:var(--foreground)]">
            {leadMetrics.openSupportEnquiries}
          </p>
        </article>
        <article className={`p-4 ${uiCardClass}`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Resolved support enquiries
          </p>
          <p className="mt-1 text-2xl font-semibold text-[color:var(--foreground)]">
            {leadMetrics.resolvedSupportEnquiries}
          </p>
        </article>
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
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium">Lead</th>
                <th className="px-2 py-2 font-medium">Listing / Routing</th>
                <th className="px-2 py-2 font-medium">Message</th>
                <th className="px-2 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => {
                const isListingLead = Boolean(lead.listing);
                const status = getLeadStatus(
                  lead,
                  latestLeadAudits.get(lead.id),
                );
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
                      <div
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${status.className}`}
                      >
                        {status.label}
                      </div>
                      {status.handledAt ? (
                        <div className="mt-1 text-xs text-[color:var(--muted-foreground)]">
                          Updated {formatTimestamp(status.handledAt)}
                        </div>
                      ) : null}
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
                        {status.canMarkActioned ? (
                          <form action={markLeadActioned}>
                            <input type="hidden" name="leadId" value={lead.id} />
                            <input
                              type="hidden"
                              name="csrfToken"
                              value={csrfToken}
                            />
                            <button
                              type="submit"
                              className={uiButtonPrimaryClass}
                            >
                              Mark actioned
                            </button>
                          </form>
                        ) : null}
                        {status.canResolveSupport ? (
                          <form action={resolveSupportLead}>
                            <input type="hidden" name="leadId" value={lead.id} />
                            <input
                              type="hidden"
                              name="csrfToken"
                              value={csrfToken}
                            />
                            <button
                              type="submit"
                              className={uiButtonPrimaryClass}
                            >
                              Mark resolved
                            </button>
                          </form>
                        ) : null}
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
                        <Link
                          href={`/admin/audit?entityId=${lead.id}`}
                          className={uiButtonSecondaryClass}
                        >
                          Audit trail
                        </Link>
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
