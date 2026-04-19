import type { Metadata } from "next";
import { LeadEnquiryForm } from "@/components/lead-enquiry-form";
import { uiSectionCardClass } from "@/components/ui";

export const metadata: Metadata = {
  title: "Contact | v-property",
  description: "Get in touch with the v-property team.",
};

export default function ContactPage() {
  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
          Contact
        </h1>
        <p className="mt-2 text-sm text-[color:var(--foreground)]">
          General enquiries:{" "}
          <span className="font-medium">hello@v-property.example</span>
        </p>
      </section>
      <LeadEnquiryForm
        title="General enquiry"
        intro="Send a portal support or listing-enquiry message. v-property can route enquiries, but does not provide legal, financial, or negotiation advice and does not handle payments."
        submitLabel="Send message"
        successMessage="Message sent successfully."
      />
    </main>
  );
}
