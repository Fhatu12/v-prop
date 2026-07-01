import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AgentListingForm } from "@/components/agent/agent-listing-form";
import { createAgentListingAction } from "@/app/agent/(protected)/listings/actions";
import {
  ensureAgentCsrfCookie,
  getAuthenticatedAgentUser,
} from "@/lib/agent-auth-server";
import { emptyAgentListingFormValues } from "@/lib/agent-listings";
import { getVhembeLocationSelectorData } from "@/lib/listings";

export const metadata: Metadata = {
  title: "New Draft | Agent Portal",
  description: "Create a new draft listing in your agent portal.",
};

export default async function AgentNewListingPage() {
  const user = await getAuthenticatedAgentUser();
  if (!user) {
    redirect("/agent/login");
  }

  const csrfToken = await ensureAgentCsrfCookie();
  const selectorData = await getVhembeLocationSelectorData().catch(() => ({
    localMunicipalityOptions: [],
    townOptionsByMunicipality: {},
    subAreaOptionsByLocation: {},
  }));

  return (
    <section className="space-y-4">
      <h2 className="font-serif text-xl font-semibold text-[color:var(--foreground)]">
        Create draft listing
      </h2>
      <AgentListingForm
        mode="create"
        csrfToken={csrfToken}
        values={emptyAgentListingFormValues}
        action={createAgentListingAction}
        localMunicipalityOptions={selectorData.localMunicipalityOptions}
        townOptionsByMunicipality={selectorData.townOptionsByMunicipality}
        subAreaOptionsByLocation={selectorData.subAreaOptionsByLocation}
        initialImages={[]}
      />
    </section>
  );
}
