import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AgentLoginForm } from "@/components/agent/agent-login-form";
import { uiCardClass } from "@/components/ui";
import {
  ensureAgentCsrfCookie,
  isAgentAuthenticated,
} from "@/lib/agent-auth-server";

export const metadata: Metadata = {
  title: "Agent Login | v-property",
  description: "Sign in to the agent portal and manage your listings.",
};

export default async function AgentLoginPage() {
  if (await isAgentAuthenticated()) {
    redirect("/agent");
  }

  const csrfToken = await ensureAgentCsrfCookie();

  return (
    <main className={`mx-auto max-w-md p-6 ${uiCardClass}`}>
      <h1 className="font-serif text-2xl font-semibold text-[color:var(--foreground)]">
        Agent login
      </h1>
      <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
        Access your listing workspace to draft and submit listings for review.
      </p>
      <div className="mt-5">
        <AgentLoginForm csrfToken={csrfToken} />
      </div>
      <p className="mt-4 text-sm text-[color:var(--muted-foreground)]">
        Need an account?{" "}
        <Link href="/agent/register" className="font-medium underline">
          Register here
        </Link>
      </p>
    </main>
  );
}
