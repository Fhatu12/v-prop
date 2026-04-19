import type { Metadata } from "next";
import { uiCardClass } from "@/components/ui";

export const metadata: Metadata = {
  title: "Disclaimer | v-property",
  description: "Important disclaimers for property listings and enquiries.",
};

export default function DisclaimerPage() {
  return (
    <main className={`space-y-4 p-6 ${uiCardClass}`}>
      <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
        Disclaimer
      </h1>
      <p className="text-sm text-[color:var(--foreground)]">
        Information on this platform is not financial, legal, tax, or investment
        advice.
      </p>
      <p className="text-sm text-[color:var(--foreground)]">
        v-property operates as a portal and enquiry-forwarding service only. It
        does not represent buyers, sellers, landlords, or tenants in
        negotiations and does not handle deposits, rent, or other transaction
        money.
      </p>
      <p className="text-sm text-[color:var(--foreground)]">
        Listings, photos, prices, and status are subject to change and may be
        updated or removed at any time.
      </p>
      <p className="text-sm text-[color:var(--foreground)]">
        Always verify property details directly with the relevant
        agent/owner/seller before making decisions or payments.
      </p>
    </main>
  );
}
