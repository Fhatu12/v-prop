"use client";

import { useActionState } from "react";
import { loginAdminAction } from "@/app/admin/actions";

export function AdminLoginForm() {
  const initialState: { error?: string } = {};
  const [state, formAction, isPending] = useActionState(
    loginAdminAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-700">Admin password</span>
        <input
          type="password"
          name="password"
          maxLength={200}
          required
          className="w-full rounded-md border border-slate-300 px-3 py-2"
        />
      </label>

      {state.error && <p className="text-sm text-red-700">{state.error}</p>}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
