"use client";

import { useActionState } from "react";
import {
  loginAgentAction,
  type AgentAuthActionState,
} from "@/app/agent/actions";
import {
  uiButtonPrimaryClass,
  uiErrorTextClass,
  uiInputClass,
} from "@/components/ui";

type AgentLoginFormProps = {
  csrfToken: string;
};

export function AgentLoginForm({ csrfToken }: AgentLoginFormProps) {
  const initialState: AgentAuthActionState = {};
  const [state, formAction, isPending] = useActionState(
    loginAgentAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="csrfToken" value={csrfToken} />

      <label className="block space-y-1 text-sm">
        <span className="font-medium text-[color:var(--foreground)]">
          Email
        </span>
        <input
          type="email"
          name="email"
          maxLength={120}
          required
          className={uiInputClass}
        />
      </label>

      <label className="block space-y-1 text-sm">
        <span className="font-medium text-[color:var(--foreground)]">
          Password
        </span>
        <input
          type="password"
          name="password"
          maxLength={120}
          required
          className={uiInputClass}
        />
      </label>

      {state.error && (
        <p className={`text-sm ${uiErrorTextClass}`}>{state.error}</p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className={uiButtonPrimaryClass}
      >
        {isPending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
