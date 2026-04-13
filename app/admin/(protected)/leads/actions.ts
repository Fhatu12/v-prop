"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminSessionCookieName } from "@/lib/admin-auth";
import {
  isAdminAuthenticated,
  verifyAdminCsrfToken,
} from "@/lib/admin-auth-server";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

function getLeadId(formData: FormData): string {
  const leadIdValue = formData.get("leadId");
  return typeof leadIdValue === "string" ? leadIdValue.trim() : "";
}

async function guardAdminLeadAction(formData: FormData): Promise<void> {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }
  if (!(await verifyAdminCsrfToken(formData))) {
    redirect("/admin/leads?error=unauthorized");
  }
}

async function getAdminActorId(): Promise<string | undefined> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(adminSessionCookieName)?.value?.trim();
  return sessionToken ? sessionToken.slice(0, 40) : undefined;
}

async function getLatestLeadAdminAction(leadId: string): Promise<string | null> {
  const latestAuditLog = await prisma.auditLog.findFirst({
    where: {
      entityType: "LEAD",
      entityId: leadId,
      action: {
        in: ["LEAD_ACTIONED", "SUPPORT_RESOLVED"],
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      action: true,
    },
  });

  return latestAuditLog?.action || null;
}

function revalidateLeadOperationPaths(): void {
  revalidatePath("/admin/leads");
  revalidatePath("/admin/audit");
}

export async function markLeadActioned(formData: FormData): Promise<void> {
  await guardAdminLeadAction(formData);

  const leadId = getLeadId(formData);
  if (!leadId || leadId.length > 40) {
    redirect("/admin/leads?error=invalid_lead");
  }

  const lead = await prisma.lead.findUnique({
    where: {
      id: leadId,
    },
    select: {
      id: true,
      listingId: true,
      listing: {
        select: {
          title: true,
        },
      },
    },
  });

  if (!lead) {
    redirect("/admin/leads?error=lead_not_found");
  }

  if (!lead.listingId) {
    redirect("/admin/leads?error=invalid_lead_type");
  }

  const latestAdminAction = await getLatestLeadAdminAction(lead.id);
  if (latestAdminAction !== "LEAD_ACTIONED") {
    await writeAuditLog({
      actorType: "ADMIN",
      actorId: await getAdminActorId(),
      action: "LEAD_ACTIONED",
      entityType: "LEAD",
      entityId: lead.id,
      summary: lead.listing?.title
        ? `Admin marked listing enquiry for "${lead.listing.title}" as actioned.`
        : `Admin marked listing enquiry ${lead.id} as actioned.`,
      metadata: {
        leadType: "LISTING_ENQUIRY",
        listingId: lead.listingId,
      },
    });
  }

  revalidateLeadOperationPaths();
  redirect("/admin/leads?success=lead_actioned");
}

export async function resolveSupportLead(formData: FormData): Promise<void> {
  await guardAdminLeadAction(formData);

  const leadId = getLeadId(formData);
  if (!leadId || leadId.length > 40) {
    redirect("/admin/leads?error=invalid_lead");
  }

  const lead = await prisma.lead.findUnique({
    where: {
      id: leadId,
    },
    select: {
      id: true,
      listingId: true,
    },
  });

  if (!lead) {
    redirect("/admin/leads?error=lead_not_found");
  }

  if (lead.listingId) {
    redirect("/admin/leads?error=invalid_lead_type");
  }

  const latestAdminAction = await getLatestLeadAdminAction(lead.id);
  if (latestAdminAction !== "SUPPORT_RESOLVED") {
    await writeAuditLog({
      actorType: "ADMIN",
      actorId: await getAdminActorId(),
      action: "SUPPORT_RESOLVED",
      entityType: "LEAD",
      entityId: lead.id,
      summary: `Admin resolved general enquiry ${lead.id}.`,
      metadata: {
        leadType: "GENERAL_ENQUIRY",
      },
    });
  }

  revalidateLeadOperationPaths();
  redirect("/admin/leads?success=support_resolved");
}
