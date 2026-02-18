import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Admin Listings | v-property",
  description: "Create and update listing records in development.",
};

export default async function AdminListingsPage() {
  const listings = await prisma.listing
    .findMany({
      include: {
        location: true,
      },
      orderBy: {
        updatedAt: "desc",
      },
    })
    .catch(() => []);

  return (
    <section className="space-y-4 rounded-xl border border-[var(--border)] bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Listings</h2>
        <Link
          href="/admin/listings/new"
          className="rounded-md bg-[var(--brand)] px-3 py-2 text-sm font-semibold text-white"
        >
          New listing
        </Link>
      </div>

      {listings.length === 0 ? (
        <p className="text-sm text-slate-600">No listings available.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="px-2 py-2 font-medium">Title</th>
                <th className="px-2 py-2 font-medium">Town</th>
                <th className="px-2 py-2 font-medium">Sale Type</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium">Featured</th>
                <th className="px-2 py-2 font-medium">Published</th>
                <th className="px-2 py-2 font-medium">Price</th>
                <th className="px-2 py-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((listing) => (
                <tr key={listing.id} className="border-b border-slate-100">
                  <td className="px-2 py-2">{listing.title}</td>
                  <td className="px-2 py-2">
                    {listing.location.town}, {listing.location.area}
                  </td>
                  <td className="px-2 py-2">{listing.saleType}</td>
                  <td className="px-2 py-2">{listing.status}</td>
                  <td className="px-2 py-2">
                    {listing.featured ? "Yes" : "No"}
                  </td>
                  <td className="px-2 py-2">
                    {listing.publishedAt
                      ? new Date(listing.publishedAt).toLocaleDateString(
                          "en-ZA",
                        )
                      : "Not published"}
                  </td>
                  <td className="px-2 py-2">
                    R {listing.price.toLocaleString("en-ZA")}
                  </td>
                  <td className="px-2 py-2">
                    <Link
                      href={`/admin/listings/${listing.id}`}
                      className="font-medium text-[var(--brand)]"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
