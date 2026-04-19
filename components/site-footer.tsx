import Link from "next/link";

type SiteFooterProps = {
  year: number;
};

export function SiteFooter({ year }: SiteFooterProps) {
  return (
    <footer className="mt-10 border-t border-[color:var(--border)] bg-[color:var(--card)]">
      <div className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-8 text-sm sm:grid-cols-[1fr_auto] sm:items-end sm:px-6">
        <div className="space-y-1.5">
          <p className="font-serif text-lg font-semibold text-[color:var(--brand)]">
            v-property
          </p>
          <p className="text-[color:var(--muted-foreground)]">
            Vhembe property listings, built for practical local search.
          </p>
          <p className="text-xs text-[color:var(--muted-foreground)]">
            Portal and enquiry-forwarding service only. v-property does not
            negotiate or handle transaction money.
          </p>
          <p className="text-xs text-[color:var(--muted-foreground)]">
            © {year} v-property
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/privacy" className="font-medium text-[color:var(--brand)]">
            Privacy
          </Link>
          <Link href="/terms" className="font-medium text-[color:var(--brand)]">
            Terms
          </Link>
          <Link
            href="/disclaimer"
            className="font-medium text-[color:var(--brand)]"
          >
            Disclaimer
          </Link>
          <Link href="/contact" className="font-medium text-[color:var(--brand)]">
            Contact
          </Link>
        </div>
      </div>
    </footer>
  );
}
