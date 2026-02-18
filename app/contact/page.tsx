import type { Metadata } from "next";
import { LeadEnquiryForm } from "@/components/lead-enquiry-form";

export const metadata: Metadata = {
  title: "Contact | v-property",
  description: "Get in touch with the v-property team.",
};

export default function ContactPage() {
  return (
    <main className="space-y-5">
      <section className="rounded-xl border border-[var(--border)] bg-white p-6">
        <h1 className="text-2xl font-semibold text-slate-900">Contact</h1>
        <p className="mt-2 text-sm text-slate-700">
          General enquiries:{" "}
          <span className="font-medium">hello@v-property.example</span>
        </p>
      </section>
      <LeadEnquiryForm
        title="General enquiry"
        intro="Send us a message and our team will respond as soon as possible."
        submitLabel="Send message"
        successMessage="Message sent successfully."
      />
    </main>
  );
}
