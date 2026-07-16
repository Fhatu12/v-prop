"use client";

import type { FormEvent } from "react";
import { useRef, useState } from "react";
import {
  uiButtonPrimaryClass,
  uiCardClass,
  uiErrorTextClass,
  uiInputClass,
} from "@/components/ui";

type LeadEnquiryFormProps = {
  listingId?: string;
  title?: string;
  intro?: string;
  submitLabel?: string;
  successMessage?: string;
  surface?: "card" | "plain";
};

export function LeadEnquiryForm({
  listingId,
  title = "Contact agent / Enquire",
  intro,
  submitLabel = "Send enquiry",
  successMessage = "Enquiry sent successfully.",
  surface = "card",
}: LeadEnquiryFormProps) {
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const isSubmittingRef = useRef(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmittingRef.current) {
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);

    const payload = {
      listingId: listingId || undefined,
      name:
        typeof formData.get("name") === "string" ? formData.get("name") : "",
      phone:
        typeof formData.get("phone") === "string" ? formData.get("phone") : "",
      email:
        typeof formData.get("email") === "string" ? formData.get("email") : "",
      message:
        typeof formData.get("message") === "string"
          ? formData.get("message")
          : "",
      company:
        typeof formData.get("company") === "string"
          ? formData.get("company")
          : "",
    };

    isSubmittingRef.current = true;
    setStatus("loading");
    setErrorMessage("");

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let errorFromBody = "";
        try {
          const errorData = (await response.json()) as { error?: string };
          if (typeof errorData?.error === "string") {
            errorFromBody = errorData.error;
          }
        } catch {
          // Ignore parse errors and use status fallback below.
        }

        setStatus("error");
        setErrorMessage(
          errorFromBody ||
            `Request failed: ${response.status} ${response.statusText}`,
        );
        return;
      }

      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        form.reset();
        setStatus("success");
        return;
      }

      setStatus("error");
      setErrorMessage(data.error || "Unable to submit enquiry right now.");
    } catch {
      setStatus("error");
      setErrorMessage("Unable to submit enquiry right now.");
    } finally {
      isSubmittingRef.current = false;
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className={`relative space-y-4 ${
        surface === "card" ? `p-5 ${uiCardClass}` : ""
      }`}
    >
      <h2 className="font-serif text-lg font-semibold text-[color:var(--foreground)]">
        {title}
      </h2>
      {intro && (
        <p className="text-sm text-[color:var(--muted-foreground)]">{intro}</p>
      )}
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-[color:var(--foreground)]">Name</span>
        <input
          type="text"
          name="name"
          minLength={2}
          maxLength={60}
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
          Email (optional)
        </span>
        <input
          type="email"
          name="email"
          maxLength={120}
          className={uiInputClass}
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium text-[color:var(--foreground)]">
          Message
        </span>
        <textarea
          name="message"
          maxLength={1000}
          rows={4}
          className={uiInputClass}
        />
      </label>
      <div
        className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
        aria-hidden="true"
      >
        <label className="block">
          Company
          <input type="text" name="company" autoComplete="off" tabIndex={-1} />
        </label>
      </div>

      {status === "success" && (
        <p className="text-sm font-medium text-[color:var(--accent)]">
          {successMessage}
        </p>
      )}
      {status === "error" && (
        <p className={`text-sm ${uiErrorTextClass}`}>{errorMessage}</p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className={uiButtonPrimaryClass}
      >
        {status === "loading" ? "Sending..." : submitLabel}
      </button>
    </form>
  );
}
