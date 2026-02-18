import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy | v-property",
  description: "How v-property handles enquiry data and contact information.",
};

export default function PrivacyPage() {
  return (
    <main className="space-y-4 rounded-xl border border-[var(--border)] bg-white p-6">
      <h1 className="text-2xl font-semibold text-slate-900">Privacy Policy</h1>
      <p className="text-sm text-slate-700">
        We collect contact details submitted through enquiry forms, including
        name, phone, optional email, and your message. If submitted from a
        listing page, the listing reference is also stored.
      </p>
      <p className="text-sm text-slate-700">
        This data is used to respond to enquiries, improve listing support, and
        monitor service quality. We do not sell lead data.
      </p>
      <p className="text-sm text-slate-700">
        Lead records are retained for operational needs and may be removed on
        request where legally permitted.
      </p>
      <p className="text-sm text-slate-700">
        Contact for privacy requests:{" "}
        <span className="font-medium">privacy@v-property.example</span>
      </p>
    </main>
  );
}
