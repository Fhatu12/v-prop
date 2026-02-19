"use server";

import { ListingStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  isAdminAuthenticated,
  verifyAdminCsrfToken,
} from "@/lib/admin-auth-server";
import { prisma } from "@/lib/prisma";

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
        status: ListingStatus.PENDING_REVIEW,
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
      redirect(`/admin/review/${listingId}?error=not_pending`);
    }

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
        status: ListingStatus.PENDING_REVIEW,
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
      redirect(`/admin/review/${listingId}?error=not_pending`);
    }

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
        status: ListingStatus.PENDING_REVIEW,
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
      redirect(`/admin/review/${listingId}?error=not_pending`);
    }

    revalidateListingPaths(listingId);
    redirect("/admin/review?success=rejected");
  } catch {
    redirect(`/admin/review/${listingId}?error=unable_to_update`);
  }
}
