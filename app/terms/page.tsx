import type { Metadata } from "next";
import { PublicContentPage } from "@/components/public-content-page";
import { termsContent } from "@/lib/public-content";

export const metadata: Metadata = {
  title: "Terms of Use | v-property",
  description: termsContent.description,
};

export default function TermsPage() {
  return <PublicContentPage {...termsContent} />;
}
