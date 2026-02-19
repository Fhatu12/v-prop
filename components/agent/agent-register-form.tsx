"use client";

import { useActionState } from "react";
import {
  registerAgentAction,
  type AgentAuthActionState,
} from "@/app/agent/actions";
import {
  uiButtonPrimaryClass,
  uiErrorTextClass,
  uiInputClass,
} from "@/components/ui";

type AgentRegisterFormProps = {
  csrfToken: string;
};

export function AgentRegisterForm({ csrfToken }: AgentRegisterFormProps) {
  const initialState: AgentAuthActionState = {};
  const [state, formAction, isPending] = useActionState(
    registerAgentAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="csrfToken" value={csrfToken} />

      <label className="block space-y-1 text-sm">
        <span className="font-medium text-[color:var(--foreground)]">Name</span>
        <input
          type="text"
          name="name"
          minLength={2}
          maxLength={80}
          required
          className={uiInputClass}
        />
      </label>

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
          Phone
        </span>
        <input
          type="text"
          name="phone"
          minLength={7}
          maxLength={20}
          required
          className={uiInputClass}
        />
      </label>

      <label className="block space-y-1 text-sm">
        <span className="font-medium text-[color:var(--foreground)]">
          Agency name
        </span>
        <input
          type="text"
          name="agencyName"
          minLength={2}
          maxLength={100}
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
          minLength={8}
          maxLength={120}
          required
          className={uiInputClass}
        />
      </label>

      <label className="block space-y-1 text-sm">
        <span className="font-medium text-[color:var(--foreground)]">
          Confirm password
        </span>
        <input
          type="password"
          name="confirmPassword"
          minLength={8}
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
        {isPending ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}
