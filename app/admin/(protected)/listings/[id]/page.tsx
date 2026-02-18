import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminListingForm } from "@/components/admin/admin-listing-form";
import {
  deleteAdminListingAction,
  updateAdminListingAction,
} from "@/app/admin/(protected)/listings/actions";
import { getAdminCsrfTokenFromCookie } from "@/lib/admin-auth-server";
import { mapListingToAdminFormValues } from "@/lib/admin-listings";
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
      <h2 className="text-lg font-semibold text-slate-900">Edit listing</h2>
      <AdminListingForm
        mode="edit"
        listingId={listing.id}
        csrfToken={csrfToken}
        values={formValues}
        action={updateAdminListingAction}
      />

      <form
        action={deleteAdminListingAction}
        className="rounded-xl border border-red-200 bg-red-50 p-4"
      >
        <input type="hidden" name="listingId" value={listing.id} />
        <input type="hidden" name="csrfToken" value={csrfToken} />
        <button
          type="submit"
          className="rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Delete listing
        </button>
      </form>
    </section>
  );
}
