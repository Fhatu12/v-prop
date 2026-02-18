import type { Metadata } from "next";
import { AdminListingForm } from "@/components/admin/admin-listing-form";
import { emptyAdminListingFormValues } from "@/lib/admin-listings";
import { getAdminCsrfTokenFromCookie } from "@/lib/admin-auth-server";
import { createAdminListingAction } from "@/app/admin/(protected)/listings/actions";

export const metadata: Metadata = {
  title: "New Listing | Admin",
  description: "Create a new listing entry in development.",
};

export default async function AdminNewListingPage() {
  const csrfToken = await getAdminCsrfTokenFromCookie();

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold text-slate-900">Create listing</h2>
      <AdminListingForm
        mode="create"
        csrfToken={csrfToken}
        values={emptyAdminListingFormValues}
        action={createAdminListingAction}
      />
    </section>
  );
}
