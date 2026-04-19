import type { Metadata } from "next";
import { PublicContentPage } from "@/components/public-content-page";
import { privacyContent } from "@/lib/public-content";

export const metadata: Metadata = {
  title: "Privacy Notice | v-property",
  description: privacyContent.description,
};

export default function PrivacyPage() {
  return <PublicContentPage {...privacyContent} />;
}
