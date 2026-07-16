import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminListingForm } from "@/components/admin/admin-listing-form";
import {
  deleteAdminListingAction,
  updateAdminListingAction,
} from "@/app/admin/(protected)/listings/actions";
import {
  uiButtonDangerClass,
  uiButtonSecondaryClass,
  uiSectionCardClass,
} from "@/components/ui";
import { getAdminCsrfTokenFromCookie } from "@/lib/admin-auth-server";
import { mapListingToAdminFormValues } from "@/lib/admin-listings";
import { getVhembeLocationSelectorData } from "@/lib/listings";
import { prisma } from "@/lib/prisma";

type PageProps = {
  params: Promise<{ id: string }> | { id: string };
};

export const metadata: Metadata = {
  title: "Edit Listing | Admin",
  description: "Edit or delete a listing entry in development.",
};

export default async function AdminEditListingPage({ params }: PageProps) {
  const { id } = await params;
  const csrfToken = await getAdminCsrfTokenFromCookie();
  const selectorData = await getVhembeLocationSelectorData().catch(() => ({
    localMunicipalityOptions: [],
    townOptionsByMunicipality: {},
    subAreaOptionsByLocation: {},
  }));
  const listing = await prisma.listing.findUnique({
    where: {
      id,
    },
    include: {
      location: true,
      agent: true,
    },
  });

  if (!listing) {
    notFound();
  }

  const formValues = mapListingToAdminFormValues(listing);

  return (
    <section className="space-y-4">
      <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
        Edit listing
      </h2>
      <AdminListingForm
        mode="edit"
        listingId={listing.id}
        csrfToken={csrfToken}
        values={formValues}
        action={updateAdminListingAction}
        localMunicipalityOptions={selectorData.localMunicipalityOptions}
        townOptionsByMunicipality={selectorData.townOptionsByMunicipality}
        subAreaOptionsByLocation={selectorData.subAreaOptionsByLocation}
      />

      <form
        action={deleteAdminListingAction}
        className={`space-y-3 border-dashed ${uiSectionCardClass}`}
      >
        <input type="hidden" name="listingId" value={listing.id} />
        <input type="hidden" name="csrfToken" value={csrfToken} />
        <p className="text-sm text-[color:var(--muted-foreground)]">
          Deleting this listing is permanent.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/listings" className={uiButtonSecondaryClass}>
            Cancel
          </Link>
          <button type="submit" className={uiButtonDangerClass}>
            Delete listing
          </button>
        </div>
      </form>
    </section>
  );
}
