export const uiCardClass =
  "rounded-[28px] border border-[color:var(--border)] bg-[color:var(--card)] text-[color:var(--card-foreground)] shadow-[0_18px_48px_-32px_rgba(28,42,46,0.45)]";

export const uiSectionCardClass = `p-6 ${uiCardClass}`;

export const uiInputClass =
  "w-full min-h-11 rounded-2xl border border-[color:var(--border)] bg-[color:var(--card)] px-4 py-3 text-sm text-[color:var(--foreground)] placeholder:text-[color:var(--muted-foreground)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]";

export const uiButtonPrimaryClass =
  "inline-flex min-h-11 items-center justify-center rounded-2xl bg-[color:var(--accent)] px-4 py-2.5 text-sm font-semibold text-[color:var(--accent-foreground)] shadow-[0_10px_24px_-18px_rgba(47,107,83,0.85)] transition hover:-translate-y-0.5 hover:brightness-95 active:translate-y-0 active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] disabled:cursor-not-allowed disabled:opacity-55";

export const uiButtonSecondaryClass =
  "inline-flex min-h-11 items-center justify-center rounded-2xl border border-[color:var(--border)] bg-[color:var(--muted)] px-4 py-2.5 text-sm font-medium text-[color:var(--foreground)] transition hover:-translate-y-0.5 hover:bg-[color:var(--muted)] hover:brightness-95 active:translate-y-0 active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] disabled:cursor-not-allowed disabled:opacity-55";

export const uiButtonDangerClass =
  "inline-flex min-h-11 items-center justify-center rounded-xl bg-[color:var(--danger)] px-4 py-2.5 text-sm font-semibold text-[color:var(--danger-foreground)] shadow-sm transition hover:brightness-95 active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] disabled:cursor-not-allowed disabled:opacity-55";

export const uiErrorTextClass = "text-[color:var(--danger)]";
