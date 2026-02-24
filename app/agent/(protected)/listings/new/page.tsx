import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AgentListingForm } from "@/components/agent/agent-listing-form";
import { createAgentListingAction } from "@/app/agent/(protected)/listings/actions";
import {
  ensureAgentCsrfCookie,
  getAuthenticatedAgentUser,
} from "@/lib/agent-auth-server";
import { emptyAgentListingFormValues } from "@/lib/agent-listings";
import {
  getLocalMunicipalityOptions,
  getSubAreaOptions,
  getVhembeTownDirectory,
} from "@/lib/listings";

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
  const [localMunicipalityOptions, townEntries] = await Promise.all([
    getLocalMunicipalityOptions().catch(() => []),
    getVhembeTownDirectory().catch(() => []),
  ]);
  const townOptionsByMunicipality = townEntries.reduce<
    Record<string, string[]>
  >((accumulator, entry) => {
    if (!entry.localMunicipality) {
      return accumulator;
    }

    if (!accumulator[entry.localMunicipality]) {
      accumulator[entry.localMunicipality] = [];
    }

    if (!accumulator[entry.localMunicipality].includes(entry.town)) {
      accumulator[entry.localMunicipality].push(entry.town);
    }

    return accumulator;
  }, {});
  Object.keys(townOptionsByMunicipality).forEach((municipality) => {
    townOptionsByMunicipality[municipality].sort((left, right) =>
      left.localeCompare(right),
    );
  });
  const subAreaOptionsEntries = await Promise.all(
    townEntries
      .filter((entry) => Boolean(entry.localMunicipality))
      .map(async (entry) => {
        const localMunicipality = entry.localMunicipality as string;
        const subAreaOptions = await getSubAreaOptions(
          localMunicipality,
          entry.town,
        );
        return {
          key: `${localMunicipality}|${entry.town}`,
          options: subAreaOptions,
        };
      }),
  );
  const subAreaOptionsByLocation = Object.fromEntries(
    subAreaOptionsEntries.map((entry) => [entry.key, entry.options]),
  );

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
        localMunicipalityOptions={localMunicipalityOptions}
        townOptionsByMunicipality={townOptionsByMunicipality}
        subAreaOptionsByLocation={subAreaOptionsByLocation}
        initialImages={[]}
      />
    </section>
  );
}
