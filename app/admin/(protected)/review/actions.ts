"use server";

import { ListingStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  isAdminAuthenticated,
  verifyAdminCsrfToken,
} from "@/lib/admin-auth-server";
import { sendEmail } from "@/lib/email";
import {
  listingApproved,
  listingRejected,
  listingRequestedChanges,
} from "@/lib/email-templates";
import { prisma } from "@/lib/prisma";

const reviewActionAllowedStatuses = [
  ListingStatus.PENDING_REVIEW,
  ListingStatus.DRAFT,
] as const;

function getListingId(formData: FormData): string {
  const listingIdValue = formData.get("listingId");
  return typeof listingIdValue === "string" ? listingIdValue.trim() : "";
}

function getReviewNote(formData: FormData): string {
  const reviewNoteValue = formData.get("reviewNote");
  return typeof reviewNoteValue === "string" ? reviewNoteValue.trim() : "";
}

function revalidateListingPaths(listingId: string): void {
  revalidatePath("/admin/review");
  revalidatePath(`/admin/review/${listingId}`);
  revalidatePath("/admin/listings");
  revalidatePath(`/admin/listings/${listingId}`);
  revalidatePath("/agent/listings");
  revalidatePath(`/agent/listings/${listingId}`);
  revalidatePath(`/listing/${listingId}`);
  revalidatePath("/for-sale");
  revalidatePath("/to-rent");
}

async function guardAdminAction(formData: FormData): Promise<void> {
  if (!(await isAdminAuthenticated())) {
    redirect("/admin/login");
  }
  if (!(await verifyAdminCsrfToken(formData))) {
    redirect("/admin/review?error=unauthorized");
  }
}

async function notifyReviewOutcome(params: {
  listingId: string;
  action: "approved" | "requested_changes" | "rejected";
  reviewNote?: string;
}): Promise<void> {
  try {
    const listing = await prisma.listing.findUnique({
      where: {
        id: params.listingId,
      },
      select: {
        title: true,
        agent: {
          select: {
            email: true,
          },
        },
      },
    });
    if (!listing?.agent.email) {
      return;
    }

    const template =
      params.action === "approved"
        ? listingApproved(listing.title, params.listingId)
        : params.action === "requested_changes"
          ? listingRequestedChanges(
              listing.title,
              params.listingId,
              params.reviewNote || "",
            )
          : listingRejected(
              listing.title,
              params.listingId,
              params.reviewNote || "",
            );

    await sendEmail({
      to: listing.agent.email,
      subject: template.subject,
      text: template.text,
    });
  } catch {
    console.error(
      `[email] failed event=review_${params.action} listingId=${params.listingId}`,
    );
  }
}

export async function approvePublishListing(formData: FormData): Promise<void> {
  await guardAdminAction(formData);

  const listingId = getListingId(formData);
  if (!listingId || listingId.length > 40) {
    redirect("/admin/review?error=invalid_listing");
  }

  const reviewedAt = new Date();

  try {
    const updated = await prisma.listing.updateMany({
      where: {
        id: listingId,
        status: {
          in: [...reviewActionAllowedStatuses],
        },
      },
      data: {
        status: ListingStatus.ACTIVE,
        publishedAt: reviewedAt,
        reviewNote: null,
        reviewedAt,
        reviewedBy: "admin",
      },
    });

    if (updated.count !== 1) {
      redirect(`/admin/review/${listingId}?error=not_reviewable`);
    }

    await notifyReviewOutcome({
      listingId,
      action: "approved",
    });

    revalidateListingPaths(listingId);
    redirect("/admin/review?success=approved");
  } catch {
    redirect(`/admin/review/${listingId}?error=unable_to_update`);
  }
}

export async function requestChangesListing(formData: FormData): Promise<void> {
  await guardAdminAction(formData);

  const listingId = getListingId(formData);
  if (!listingId || listingId.length > 40) {
    redirect("/admin/review?error=invalid_listing");
  }

  const reviewNote = getReviewNote(formData);
  if (!reviewNote || reviewNote.length > 800) {
    redirect(`/admin/review/${listingId}?error=invalid_review_note`);
  }

  try {
    const updated = await prisma.listing.updateMany({
      where: {
        id: listingId,
        status: {
          in: [...reviewActionAllowedStatuses],
        },
      },
      data: {
        status: ListingStatus.DRAFT,
        publishedAt: null,
        reviewNote,
        reviewedAt: new Date(),
        reviewedBy: "admin",
      },
    });

    if (updated.count !== 1) {
      redirect(`/admin/review/${listingId}?error=not_reviewable`);
    }

    await notifyReviewOutcome({
      listingId,
      action: "requested_changes",
      reviewNote,
    });

    revalidateListingPaths(listingId);
    redirect("/admin/review?success=requested_changes");
  } catch {
    redirect(`/admin/review/${listingId}?error=unable_to_update`);
  }
}

export async function rejectListing(formData: FormData): Promise<void> {
  await guardAdminAction(formData);

  const listingId = getListingId(formData);
  if (!listingId || listingId.length > 40) {
    redirect("/admin/review?error=invalid_listing");
  }

  const reviewNote = getReviewNote(formData);
  if (!reviewNote || reviewNote.length > 800) {
    redirect(`/admin/review/${listingId}?error=invalid_review_note`);
  }

  try {
    const updated = await prisma.listing.updateMany({
      where: {
        id: listingId,
        status: {
          in: [...reviewActionAllowedStatuses],
        },
      },
      data: {
        status: ListingStatus.REJECTED,
        publishedAt: null,
        reviewNote,
        reviewedAt: new Date(),
        reviewedBy: "admin",
      },
    });

    if (updated.count !== 1) {
      redirect(`/admin/review/${listingId}?error=not_reviewable`);
    }

    await notifyReviewOutcome({
      listingId,
      action: "rejected",
      reviewNote,
    });

    revalidateListingPaths(listingId);
    redirect("/admin/review?success=rejected");
  } catch {
    redirect(`/admin/review/${listingId}?error=unable_to_update`);
  }
}
