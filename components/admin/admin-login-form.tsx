"use client";

import { useActionState } from "react";
import { loginAdminAction } from "@/app/admin/actions";
import {
  uiButtonPrimaryClass,
  uiErrorTextClass,
  uiInputClass,
} from "@/components/ui";

export function AdminLoginForm() {
  const initialState: { error?: string } = {};
  const [state, formAction, isPending] = useActionState(
    loginAdminAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-[color:var(--foreground)]">
          Admin password
        </span>
        <input
          type="password"
          name="password"
          maxLength={200}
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
