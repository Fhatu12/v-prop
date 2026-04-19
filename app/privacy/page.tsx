import type { Metadata } from "next";
import { uiCardClass } from "@/components/ui";

export const metadata: Metadata = {
  title: "Privacy | v-property",
  description: "How v-property handles enquiry data and contact information.",
};

export default function PrivacyPage() {
  return (
    <main className={`space-y-4 p-6 ${uiCardClass}`}>
      <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
        Privacy Policy
      </h1>
      <p className="text-sm text-[color:var(--foreground)]">
        We collect contact details submitted through enquiry forms, including
        name, phone, optional email, and your message. If submitted from a
        listing page, the listing reference is also stored.
      </p>
      <p className="text-sm text-[color:var(--foreground)]">
        This data is used to respond to enquiries, improve listing support, and
        monitor service quality. We may forward listing enquiries to the
        relevant listing practitioner. We do not sell lead data.
      </p>
      <p className="text-sm text-[color:var(--foreground)]">
        Lead records are retained for operational needs and may be removed on
        request where legally permitted.
      </p>
      <p className="text-sm text-[color:var(--foreground)]">
        Contact for privacy requests:{" "}
        <span className="font-medium">privacy@v-property.example</span>
      </p>
    </main>
  );
}
