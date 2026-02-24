"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  getAuthenticatedAgentUser,
  verifyAgentCsrfToken,
} from "@/lib/agent-auth-server";
import {
  createAgentListing,
  deleteAgentDraftListing,
  initialAgentListingActionState,
  parseAgentListingDraftForm,
  parseAgentListingForm,
  submitAgentListingForReview,
  updateAgentDraftListing,
  type AgentListingActionState,
} from "@/lib/agent-listings";
import { writeAuditLog } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { listingSubmitted } from "@/lib/email-templates";
import { prisma } from "@/lib/prisma";
import { isAgentSubscriptionActive } from "@/lib/subscription";

function getUnauthorizedState(): AgentListingActionState {
  return {
    ...initialAgentListingActionState,
    error: "Unauthorized.",
  };
}

function getListingId(formData: FormData): string {
  const listingIdValue = formData.get("listingId");
  return typeof listingIdValue === "string" ? listingIdValue.trim() : "";
}

export async function createAgentListingAction(
  _previousState: AgentListingActionState,
  formData: FormData,
): Promise<AgentListingActionState> {
  const hasListingIdContext = Boolean(getListingId(formData));
  const isWizardCreate =
    formData.get("wizardCreate") === "1" || !hasListingIdContext;
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    return getUnauthorizedState();
  }
  if (!(await verifyAgentCsrfToken(formData))) {
    return getUnauthorizedState();
  }

  const { input, fieldErrors } = isWizardCreate
    ? parseAgentListingDraftForm(formData)
    : parseAgentListingForm(formData);
  if (!input) {
    return {
      ...initialAgentListingActionState,
      error: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  try {
    const listing = await createAgentListing(user.agentId, input);
    await writeAuditLog({
      actorType: "AGENT",
      actorId: user.agentId,
      actorEmail: user.email,
      action: "LISTING_CREATE",
      entityType: "LISTING",
      entityId: listing.id,
      summary: `Agent created listing draft "${listing.title}".`,
      metadata: {
        status: listing.status,
      },
    });
    revalidatePath("/agent");
    revalidatePath("/agent/listings");
    if (isWizardCreate) {
      return {
        ok: true,
        createdId: listing.id,
        message: "Draft listing created.",
        fieldErrors: {},
      };
    }

    redirect(`/agent/listings/${listing.id}`);
  } catch {
    return {
      ...initialAgentListingActionState,
      error: "Unable to create draft listing.",
    };
  }
}

export async function updateAgentListingAction(
  _previousState: AgentListingActionState,
  formData: FormData,
): Promise<AgentListingActionState> {
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    return getUnauthorizedState();
  }
  if (!(await verifyAgentCsrfToken(formData))) {
    return getUnauthorizedState();
  }

  const listingId = getListingId(formData);
  if (!listingId || listingId.length > 40) {
    return {
      ...initialAgentListingActionState,
      error: "Listing identifier is invalid.",
    };
  }

  const { input, fieldErrors } = parseAgentListingForm(formData);
  if (!input) {
    return {
      ...initialAgentListingActionState,
      error: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  try {
    const updated = await updateAgentDraftListing(
      user.agentId,
      listingId,
      input,
    );
    if (!updated) {
      return {
        ...initialAgentListingActionState,
        error: "Only draft listings can be edited.",
      };
    }

    await writeAuditLog({
      actorType: "AGENT",
      actorId: user.agentId,
      actorEmail: user.email,
      action: "LISTING_EDIT",
      entityType: "LISTING",
      entityId: listingId,
      summary: `Agent edited draft listing ${listingId}.`,
      metadata: {
        status: "DRAFT",
      },
    });

    revalidatePath("/agent");
    revalidatePath("/agent/listings");
    revalidatePath(`/agent/listings/${listingId}`);
    return {
      ok: true,
      message: "Draft listing updated.",
      fieldErrors: {},
    };
  } catch {
    return {
      ...initialAgentListingActionState,
      error: "Unable to update draft listing.",
    };
  }
}

export async function deleteAgentListingAction(
  formData: FormData,
): Promise<void> {
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    redirect("/agent/login");
  }
  if (!(await verifyAgentCsrfToken(formData))) {
    redirect("/agent/listings");
  }

  const listingId = getListingId(formData);
  if (!listingId || listingId.length > 40) {
    redirect("/agent/listings");
  }

  try {
    const deleted = await deleteAgentDraftListing(user.agentId, listingId);
    if (deleted) {
      await writeAuditLog({
        actorType: "AGENT",
        actorId: user.agentId,
        actorEmail: user.email,
        action: "LISTING_DELETE",
        entityType: "LISTING",
        entityId: listingId,
        summary: `Agent deleted draft listing ${listingId}.`,
      });
    }
    revalidatePath("/agent");
    revalidatePath("/agent/listings");
  } catch {
    // Ignore and return to listing list.
  }

  redirect("/agent/listings");
}

export async function submitAgentListingForReviewAction(
  formData: FormData,
): Promise<void> {
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    redirect("/agent/login");
  }
  if (!(await verifyAgentCsrfToken(formData))) {
    redirect("/agent/listings");
  }

  const listingId = getListingId(formData);
  if (!listingId || listingId.length > 40) {
    redirect("/agent/listings");
  }

  const hasActiveSubscription = await isAgentSubscriptionActive(user.agentId);
  if (!hasActiveSubscription) {
    redirect("/agent/subscription?error=subscription_required");
  }

  const draftLocation = await prisma.listing.findFirst({
    where: {
      id: listingId,
      agentId: user.agentId,
      status: "DRAFT",
    },
    select: {
      location: {
        select: {
          town: true,
          localMunicipality: true,
        },
      },
    },
  });
  if (
    draftLocation &&
    (!draftLocation.location.localMunicipality ||
      !draftLocation.location.town.trim())
  ) {
    redirect(`/agent/listings/${listingId}?error=location_required`);
  }

  try {
    const submitted = await submitAgentListingForReview(
      user.agentId,
      listingId,
    );
    if (!submitted) {
      redirect(`/agent/listings/${listingId}?error=images_required`);
    }

    await writeAuditLog({
      actorType: "AGENT",
      actorId: user.agentId,
      actorEmail: user.email,
      action: "LISTING_SUBMIT",
      entityType: "LISTING",
      entityId: listingId,
      summary: `Agent submitted listing ${listingId} for review.`,
      metadata: {
        fromStatus: "DRAFT",
        toStatus: "PENDING_REVIEW",
      },
    });

    const submittedListing = await prisma.listing.findFirst({
      where: {
        id: listingId,
        agentId: user.agentId,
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
    if (submittedListing?.agent.email) {
      const template = listingSubmitted(submittedListing.title, listingId);
      try {
        await sendEmail({
          to: submittedListing.agent.email,
          subject: template.subject,
          text: template.text,
        });
      } catch {
        console.error(
          `[email] failed event=listing_submitted listingId=${listingId}`,
        );
      }
    }

    revalidatePath("/agent");
    revalidatePath("/agent/listings");
    revalidatePath(`/agent/listings/${listingId}`);
  } catch {
    // Ignore and return to current page.
  }

  redirect(`/agent/listings/${listingId}`);
}
