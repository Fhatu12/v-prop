import type { Metadata } from "next";
import { AdminListingForm } from "@/components/admin/admin-listing-form";
import { emptyAdminListingFormValues } from "@/lib/admin-listings";
import { getAdminCsrfTokenFromCookie } from "@/lib/admin-auth-server";
import { createAdminListingAction } from "@/app/admin/(protected)/listings/actions";
import { getVhembeLocationSelectorData } from "@/lib/listings";

export const metadata: Metadata = {
  title: "New Listing | Admin",
  description: "Create a new listing entry in development.",
};

export default async function AdminNewListingPage() {
  const csrfToken = await getAdminCsrfTokenFromCookie();
  const selectorData = await getVhembeLocationSelectorData().catch(() => ({
    localMunicipalityOptions: [],
    townOptionsByMunicipality: {},
    subAreaOptionsByLocation: {},
  }));

  return (
    <section className="space-y-4">
      <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
        Create listing
      </h2>
      <AdminListingForm
        mode="create"
        csrfToken={csrfToken}
        values={emptyAdminListingFormValues}
        action={createAdminListingAction}
        localMunicipalityOptions={selectorData.localMunicipalityOptions}
        townOptionsByMunicipality={selectorData.townOptionsByMunicipality}
        subAreaOptionsByLocation={selectorData.subAreaOptionsByLocation}
      />
    </section>
  );
}
