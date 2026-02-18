"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  isAdminAuthenticated,
  verifyAdminCsrfToken,
} from "@/lib/admin-auth-server";
import {
  createAdminListing,
  deleteAdminListing,
  initialAdminListingActionState,
  parseAdminListingForm,
  type AdminListingActionState,
  updateAdminListing,
} from "@/lib/admin-listings";

function getUnauthorizedState(): AdminListingActionState {
  return {
    ...initialAdminListingActionState,
    error: "Unauthorized.",
  };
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
    await updateAdminListing(listingId, input);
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
    revalidatePath("/admin/listings");
    revalidatePath("/for-sale");
    revalidatePath("/to-rent");
  } catch {
    // Ignore delete errors and return to the list view.
  }

  redirect("/admin/listings");
}
