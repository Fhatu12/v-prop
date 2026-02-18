import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms | v-property",
  description: "Terms of use for v-property listing services.",
};

export default function TermsPage() {
  return (
    <main className="space-y-4 rounded-xl border border-[var(--border)] bg-white p-6">
      <h1 className="text-2xl font-semibold text-slate-900">Terms of Use</h1>
      <p className="text-sm text-slate-700">
        v-property is an informational listing platform for properties in and
        around Vhembe. Content is provided for browsing and enquiry purposes.
      </p>
      <p className="text-sm text-slate-700">
        Listing accuracy is not guaranteed. Pricing, availability, and details
        may change without notice.
      </p>
      <p className="text-sm text-slate-700">
        Use of this platform does not create an agency, brokerage, legal, or
        fiduciary relationship between users and v-property.
      </p>
      <p className="text-sm text-slate-700">
        You agree not to misuse the platform, submit harmful content, or use
        automated scraping beyond reasonable browsing.
      </p>
    </main>
  );
}
