"use client";

import { useState } from "react";
import {
  uiButtonPrimaryClass,
  uiButtonSecondaryClass,
  uiErrorTextClass,
} from "@/components/ui";

type SubscriptionActionsProps = {
  canManageBilling: boolean;
};

type ApiResult = {
  ok?: boolean;
  url?: string;
  error?: string;
};

export function SubscriptionActions({
  canManageBilling,
}: SubscriptionActionsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function openSession(endpoint: string): Promise<void> {
    setIsLoading(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
      });
      const data = (await response
        .json()
        .catch(() => null)) as ApiResult | null;
      if (!response.ok || !data?.ok || !data.url) {
        setError(data?.error || "Unable to open billing flow.");
        setIsLoading(false);
        return;
      }

      window.location.href = data.url;
    } catch {
      setError("Unable to open billing flow.");
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => openSession("/api/agent/checkout")}
          disabled={isLoading}
          className={uiButtonPrimaryClass}
        >
          {isLoading ? "Opening..." : "Subscribe"}
        </button>
        <button
          type="button"
          onClick={() => openSession("/api/agent/billing-portal")}
          disabled={isLoading || !canManageBilling}
          className={uiButtonSecondaryClass}
        >
          Manage billing
        </button>
      </div>
      {error ? <p className={`text-sm ${uiErrorTextClass}`}>{error}</p> : null}
    </div>
  );
}
