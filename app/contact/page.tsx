import type { Metadata } from "next";
import { LeadEnquiryForm } from "@/components/lead-enquiry-form";
import { uiSectionCardClass } from "@/components/ui";

export const metadata: Metadata = {
  title: "Contact | v-property",
  description: "Contact details for the v-property website and operator.",
};

export default function ContactPage() {
  return (
    <main className="space-y-6">
      <section className={uiSectionCardClass}>
        <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
          Contact
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[color:var(--foreground)]">
          v-property is a property listing and enquiry-forwarding platform
          focused on Limpopo/Vhembe. Use the contact details below for general
          website, privacy, or legal/compliance queries.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className={uiSectionCardClass}>
          <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
            Public contact details
          </h2>
          <div className="mt-3 space-y-2 text-sm text-[color:var(--foreground)]">
            <p>
              Email:{" "}
              <a
                href="mailto:info@sikhwarigroup.com"
                className="font-medium text-[var(--brand)]"
              >
                info@sikhwarigroup.com
              </a>
            </p>
            <p>
              Telephone:{" "}
              <a
                href="tel:+27829974112"
                className="font-medium text-[var(--brand)]"
              >
                +27829974112
              </a>
            </p>
            <p>Information Officer: Fhatuwani Sikhwari</p>
            <p>Additional contacts: Fhatuwani.Sikhwari@sikhwarigroup.com</p>
            <p>Tendani.Sikhwari@sikhwarigroup.com</p>
          </div>
        </article>

        <article className={uiSectionCardClass}>
          <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
            Operator details
          </h2>
          <div className="mt-3 space-y-2 text-sm text-[color:var(--foreground)]">
            <p>Sikhwari Group (Pty) Ltd</p>
            <p>Registration number: 2026/166219/07</p>
            <address className="not-italic leading-relaxed">
              Unit 93 Amber Hill
              <br />
              26 Lemonwood Street
              <br />
              Centurion
              <br />
              Gauteng
              <br />
              0144
              <br />
              South Africa
            </address>
          </div>
        </article>
      </section>

      <LeadEnquiryForm
        title="Contact v-property"
        intro="Use this form for general website, privacy, or legal/compliance queries. For a listing-specific enquiry, use the form on the relevant listing page so v-property can forward it to the relevant listing practitioner or responsible contact."
        submitLabel="Send message"
        successMessage="Message sent successfully."
      />
    </main>
  );
}
