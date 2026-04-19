import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AgentRegisterForm } from "@/components/agent/agent-register-form";
import { uiCardClass } from "@/components/ui";
import { isAgentAuthenticated } from "@/lib/agent-auth-server";

export const metadata: Metadata = {
  title: "Agent Register | v-property",
  description:
    "Create a practitioner account to manage listings for the v-property portal.",
};

export default async function AgentRegisterPage() {
  if (await isAgentAuthenticated()) {
    redirect("/agent");
  }

  return (
    <main className={`mx-auto max-w-md p-6 ${uiCardClass}`}>
      <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
        Agent registration
      </h1>
      <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
        Register your agency account to create and submit listings for review.
        Live publication remains operator-controlled and limited to verified
        PPRA practitioners.
      </p>
      <div className="mt-5">
        <AgentRegisterForm />
      </div>
      <p className="mt-4 text-sm text-[color:var(--muted-foreground)]">
        Already have an account?{" "}
        <Link href="/agent/login" className="font-medium underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
