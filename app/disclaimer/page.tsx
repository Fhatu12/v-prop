import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Disclaimer | v-property",
  description: "Important disclaimers for property listings and enquiries.",
};

export default function DisclaimerPage() {
  return (
    <main className="space-y-4 rounded-xl border border-[var(--border)] bg-white p-6">
      <h1 className="text-2xl font-semibold text-slate-900">Disclaimer</h1>
      <p className="text-sm text-slate-700">
        Information on this platform is not financial, legal, tax, or investment
        advice.
      </p>
      <p className="text-sm text-slate-700">
        Listings, photos, prices, and status are subject to change and may be
        updated or removed at any time.
      </p>
      <p className="text-sm text-slate-700">
        Always verify property details directly with the relevant
        agent/owner/seller before making decisions or payments.
      </p>
    </main>
  );
}
