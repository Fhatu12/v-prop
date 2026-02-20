type EmailTemplate = {
  subject: string;
  text: string;
};

function formatOptionalNote(note: string): string {
  const trimmed = note.trim();
  return trimmed || "No review note provided.";
}

function formatOptionalEmail(email?: string): string {
  const trimmed = email?.trim();
  return trimmed || "Not provided";
}

function formatOptionalMessage(message: string): string {
  const trimmed = message.trim();
  return trimmed || "No message provided.";
}

export function listingSubmitted(
  listingTitle: string,
  listingId: string,
): EmailTemplate {
  return {
    subject: `Listing submitted for review: ${listingTitle}`,
    text: `Your listing "${listingTitle}" has been submitted for review.\nListing ID: ${listingId}`,
  };
}

export function listingApproved(
  listingTitle: string,
  listingId: string,
): EmailTemplate {
  return {
    subject: `Listing approved and published: ${listingTitle}`,
    text: `Your listing "${listingTitle}" was approved and published.\nListing ID: ${listingId}`,
  };
}

export function listingRequestedChanges(
  listingTitle: string,
  listingId: string,
  note: string,
): EmailTemplate {
  return {
    subject: `Changes requested for listing: ${listingTitle}`,
    text: `Changes were requested for "${listingTitle}".\nListing ID: ${listingId}\nReview note: ${formatOptionalNote(note)}`,
  };
}

export function listingRejected(
  listingTitle: string,
  listingId: string,
  note: string,
): EmailTemplate {
  return {
    subject: `Listing rejected: ${listingTitle}`,
    text: `Your listing "${listingTitle}" was rejected.\nListing ID: ${listingId}\nReview note: ${formatOptionalNote(note)}`,
  };
}

export function newLeadToAgent(
  listingTitle: string,
  listingId: string,
  leadName: string,
  leadPhone: string,
  leadEmail: string | undefined,
  message: string,
): EmailTemplate {
  return {
    subject: `New enquiry for ${listingTitle}`,
    text: `You received a new listing enquiry.\nListing: ${listingTitle}\nListing ID: ${listingId}\nLead name: ${leadName}\nLead phone: ${leadPhone}\nLead email: ${formatOptionalEmail(leadEmail)}\nMessage: ${formatOptionalMessage(message)}`,
  };
}

export function newLeadToAdmin(
  leadName: string,
  leadPhone: string,
  leadEmail: string | undefined,
  message: string,
): EmailTemplate {
  return {
    subject: "New general enquiry",
    text: `A new general enquiry was submitted.\nLead name: ${leadName}\nLead phone: ${leadPhone}\nLead email: ${formatOptionalEmail(leadEmail)}\nMessage: ${formatOptionalMessage(message)}`,
  };
}
