"use client";

import {
  uiButtonPrimaryClass,
  uiErrorTextClass,
  uiSectionCardClass,
} from "@/components/ui";

type ErrorPageProps = {
  error: Error;
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <main className={`mx-auto max-w-2xl text-center ${uiSectionCardClass}`}>
      <h1 className="text-2xl font-semibold text-[color:var(--foreground)]">
        Something went wrong
      </h1>
      <p className={`mt-2 text-sm ${uiErrorTextClass}`} role="alert">
        {error.message || "An unexpected error occurred. Please try again."}
      </p>
      <button
        type="button"
        onClick={reset}
        className={`mt-4 ${uiButtonPrimaryClass}`}
      >
        Try again
      </button>
    </main>
  );
}
