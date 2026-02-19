"use client";

import { useEffect, useState } from "react";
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

type AgentCsrfResponse = {
  ok?: boolean;
  csrfToken?: unknown;
};

export function AgentRegisterForm() {
  const initialState: AgentAuthActionState = {};
  const [state, formAction, isPending] = useActionState(
    registerAgentAction,
    initialState,
  );
  const [csrfToken, setCsrfToken] = useState("");
  const [csrfError, setCsrfError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadCsrfToken() {
      try {
        const response = await fetch("/api/agent/csrf", {
          method: "GET",
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error("CSRF endpoint failed");
        }

        const payload = (await response.json()) as AgentCsrfResponse;
        const token =
          payload.ok && typeof payload.csrfToken === "string"
            ? payload.csrfToken
            : "";
        if (!token) {
          throw new Error("CSRF payload invalid");
        }

        if (!isMounted) {
          return;
        }

        setCsrfToken(token);
        setCsrfError("");
      } catch {
        if (!isMounted) {
          return;
        }

        setCsrfError("Unable to start session. Refresh and try again.");
      }
    }

    void loadCsrfToken();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <form action={formAction} className="space-y-4">
      {csrfToken ? (
        <input type="hidden" name="csrfToken" value={csrfToken} />
      ) : null}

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

      {csrfError ? (
        <p className={`text-sm ${uiErrorTextClass}`}>{csrfError}</p>
      ) : null}
      {!csrfError && state.error ? (
        <p className={`text-sm ${uiErrorTextClass}`}>{state.error}</p>
      ) : null}

      <button
        type="submit"
        disabled={isPending || !csrfToken}
        className={uiButtonPrimaryClass}
      >
        {csrfToken
          ? isPending
            ? "Creating account..."
            : "Create account"
          : "Loading..."}
      </button>
    </form>
  );
}
