"use server";

import { ListingStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminSessionCookieName } from "@/lib/admin-auth";
import {
  isAdminAuthenticated,
  verifyAdminCsrfToken,
} from "@/lib/admin-auth-server";
import { writeAuditLog } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import {
  listingApproved,
  listingRejected,
  listingRequestedChanges,
  listingSubmitted,
} from "@/lib/email-templates";
import {
  createAdminListing,
  deleteAdminListing,
  initialAdminListingActionState,
  parseAdminListingForm,
  type AdminListingActionState,
  updateAdminListing,
} from "@/lib/admin-listings";
import { prisma } from "@/lib/prisma";

function getUnauthorizedState(): AdminListingActionState {
  return {
    ...initialAdminListingActionState,
    error: "Unauthorized.",
  };
}

async function getAdminActorId(): Promise<string | undefined> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(adminSessionCookieName)?.value?.trim();
  return sessionToken ? sessionToken.slice(0, 40) : undefined;
}

function getStatusTransitionTemplate(input: {
  previousStatus: ListingStatus;
  currentStatus: ListingStatus;
  listingTitle: string;
  listingId: string;
  reviewNote: string | null;
  publishedAt: Date | null;
}): { subject: string; text: string } | null {
  if (input.previousStatus === input.currentStatus) {
    return null;
  }
  if (
    input.currentStatus === ListingStatus.ACTIVE &&
    input.publishedAt instanceof Date
  ) {
    return listingApproved(input.listingTitle, input.listingId);
  }
  if (input.currentStatus === ListingStatus.DRAFT && input.reviewNote) {
    return listingRequestedChanges(
      input.listingTitle,
      input.listingId,
      input.reviewNote,
    );
  }
  if (input.currentStatus === ListingStatus.REJECTED) {
    return listingRejected(
      input.listingTitle,
      input.listingId,
      input.reviewNote || "",
    );
  }
  if (input.currentStatus === ListingStatus.PENDING_REVIEW) {
    return listingSubmitted(input.listingTitle, input.listingId);
  }

  return null;
}

export async function createAdminListingAction(
  _previousState: AdminListingActionState,
  formData: FormData,
): Promise<AdminListingActionState> {
  if (!(await isAdminAuthenticated())) {
    return getUnauthorizedState();
  }
  if (!(await verifyAdminCsrfToken(formData))) {
    return getUnauthorizedState();
  }

  const { input, fieldErrors } = parseAdminListingForm(formData);
  if (!input) {
    return {
      ...initialAdminListingActionState,
      error: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  try {
    const listing = await createAdminListing(input);
    revalidatePath("/");
    revalidatePath("/areas");
    revalidatePath("/areas/limpopo/vhembe");
    revalidatePath("/estate-agents");
    revalidatePath("/sitemap.xml");
    revalidatePath("/admin/listings");
    revalidatePath("/for-sale");
    revalidatePath("/to-rent");
    redirect(`/admin/listings/${listing.id}`);
  } catch {
    return {
      ...initialAdminListingActionState,
      error: "Unable to create listing.",
    };
  }
}

export async function updateAdminListingAction(
  _previousState: AdminListingActionState,
  formData: FormData,
): Promise<AdminListingActionState> {
  if (!(await isAdminAuthenticated())) {
    return getUnauthorizedState();
  }
  if (!(await verifyAdminCsrfToken(formData))) {
    return getUnauthorizedState();
  }

  const listingIdValue = formData.get("listingId");
  const listingId =
    typeof listingIdValue === "string" ? listingIdValue.trim() : "";
  if (!listingId || listingId.length > 40) {
    return {
      ...initialAdminListingActionState,
      error: "Listing identifier is invalid.",
    };
  }

  const { input, fieldErrors } = parseAdminListingForm(formData);
  if (!input) {
    return {
      ...initialAdminListingActionState,
      error: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  try {
    let previousStatus: ListingStatus | null = null;
    try {
      const previousListing = await prisma.listing.findUnique({
        where: {
          id: listingId,
        },
        select: {
          status: true,
        },
      });
      previousStatus = previousListing?.status ?? null;
    } catch {
      previousStatus = null;
    }

    await updateAdminListing(listingId, input);

    if (previousStatus && previousStatus !== input.status) {
      const updatedListing = await prisma.listing.findUnique({
        where: {
          id: listingId,
        },
        select: {
          status: true,
          title: true,
          reviewNote: true,
          publishedAt: true,
          agent: {
            select: {
              id: true,
              email: true,
            },
          },
        },
      });

      const adminActorId = await getAdminActorId();
      await writeAuditLog({
        actorType: "ADMIN",
        actorId: adminActorId,
        action: "LISTING_STATUS_CHANGE",
        entityType: "LISTING",
        entityId: listingId,
        summary: `Admin changed listing status ${previousStatus} -> ${input.status}.`,
        metadata: {
          listingId,
          agentId: updatedListing?.agent.id || null,
          fromStatus: previousStatus,
          toStatus: input.status,
        },
      });

      if (updatedListing?.agent.email) {
        const template = getStatusTransitionTemplate({
          previousStatus,
          currentStatus: updatedListing.status,
          listingTitle: updatedListing.title,
          listingId,
          reviewNote: updatedListing.reviewNote,
          publishedAt: updatedListing.publishedAt,
        });
        if (template) {
          try {
            await sendEmail({
              to: updatedListing.agent.email,
              subject: template.subject,
              text: template.text,
            });
          } catch {
            console.error(
              `[email] failed event=admin_status_update listingId=${listingId}`,
            );
          }
        }
      }
    }

    revalidatePath("/");
    revalidatePath("/areas");
    revalidatePath("/areas/limpopo/vhembe");
    revalidatePath("/estate-agents");
    revalidatePath("/sitemap.xml");
    revalidatePath("/admin/listings");
    revalidatePath(`/admin/listings/${listingId}`);
    revalidatePath(`/listing/${listingId}`);
    revalidatePath("/for-sale");
    revalidatePath("/to-rent");
    return {
      ok: true,
      message: "Listing updated.",
      fieldErrors: {},
    };
  } catch {
    return {
      ...initialAdminListingActionState,
      error: "Unable to update listing.",
    };
  }
}

export async function deleteAdminListingAction(
  formData: FormData,
): Promise<void> {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }
  if (!(await verifyAdminCsrfToken(formData))) {
    redirect("/admin/listings");
  }

  const listingIdValue = formData.get("listingId");
  const listingId =
    typeof listingIdValue === "string" ? listingIdValue.trim() : "";

  if (!listingId || listingId.length > 40) {
    redirect("/admin/listings");
  }

  try {
    await deleteAdminListing(listingId);
    revalidatePath("/");
    revalidatePath("/areas");
    revalidatePath("/areas/limpopo/vhembe");
    revalidatePath("/estate-agents");
    revalidatePath("/sitemap.xml");
    revalidatePath("/admin/listings");
    revalidatePath("/for-sale");
    revalidatePath("/to-rent");
  } catch {
    // Ignore delete errors and return to the list view.
  }

  redirect("/admin/listings");
}
