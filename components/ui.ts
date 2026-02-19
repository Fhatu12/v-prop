export const uiCardClass =
  "rounded-2xl border border-[color:var(--border)] bg-[color:var(--card)] text-[color:var(--card-foreground)] shadow-sm";

export const uiSectionCardClass = `p-6 ${uiCardClass}`;

export const uiInputClass =
  "w-full min-h-11 rounded-xl border border-[color:var(--border)] bg-[color:var(--card)] px-3.5 py-2.5 text-sm text-[color:var(--foreground)] placeholder:text-[color:var(--muted-foreground)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]";

export const uiButtonPrimaryClass =
  "inline-flex min-h-11 items-center justify-center rounded-xl bg-[color:var(--accent)] px-4 py-2.5 text-sm font-semibold text-[color:var(--accent-foreground)] shadow-sm transition hover:brightness-95 active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] disabled:cursor-not-allowed disabled:opacity-55";

export const uiButtonSecondaryClass =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-[color:var(--border)] bg-[color:var(--muted)] px-4 py-2.5 text-sm font-medium text-[color:var(--foreground)] transition hover:bg-[color:var(--muted)] hover:brightness-95 active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] disabled:cursor-not-allowed disabled:opacity-55";

export const uiButtonDangerClass =
  "inline-flex min-h-11 items-center justify-center rounded-xl bg-[color:var(--danger)] px-4 py-2.5 text-sm font-semibold text-[color:var(--danger-foreground)] shadow-sm transition hover:brightness-95 active:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)] disabled:cursor-not-allowed disabled:opacity-55";

export const uiErrorTextClass = "text-[color:var(--danger)]";
