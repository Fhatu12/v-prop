import type { Metadata } from "next";
import { uiCardClass } from "@/components/ui";

export const metadata: Metadata = {
  title: "Terms | v-property",
  description: "Terms of use for the v-property portal and enquiry-forwarding service.",
};

export default function TermsPage() {
  return (
    <main className={`space-y-4 p-6 ${uiCardClass}`}>
      <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
        Terms of Use
      </h1>
      <p className="text-sm text-[color:var(--foreground)]">
        v-property is an informational listing platform for properties in and
        around Vhembe. Content is provided for browsing and enquiry-forwarding
        purposes only.
      </p>
      <p className="text-sm text-[color:var(--foreground)]">
        Listing accuracy is not guaranteed. Pricing, availability, and details
        may change without notice.
      </p>
      <p className="text-sm text-[color:var(--foreground)]">
        Use of this platform does not create an agency, brokerage, legal, or
        fiduciary relationship between users and v-property.
      </p>
      <p className="text-sm text-[color:var(--foreground)]">
        v-property does not accept mandates in its own name, negotiate on
        behalf of users, provide legal or financial advice, or receive
        deposits, rent, trust money, or other transaction funds.
      </p>
      <p className="text-sm text-[color:var(--foreground)]">
        You agree not to misuse the platform, submit harmful content, or use
        automated scraping beyond reasonable browsing.
      </p>
    </main>
  );
}
