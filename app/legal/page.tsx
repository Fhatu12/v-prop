import type { Metadata } from "next";
import { PublicContentPage } from "@/components/public-content-page";
import { legalContent } from "@/lib/public-content";

export const metadata: Metadata = {
  title: "Website Disclosures / Legal Information | v-property",
  description: legalContent.description,
};

export default function LegalPage() {
  return <PublicContentPage {...legalContent} />;
}
