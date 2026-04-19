import type { Metadata } from "next";
import { PublicContentPage } from "@/components/public-content-page";
import { howItWorksContent } from "@/lib/public-content";

export const metadata: Metadata = {
  title: "How It Works | v-property",
  description: howItWorksContent.description,
};

export default function HowItWorksPage() {
  return <PublicContentPage {...howItWorksContent} />;
}
