import Link from "next/link";

type SiteFooterProps = {
  year: number;
};

export function SiteFooter({ year }: SiteFooterProps) {
  return (
    <footer className="mt-10 border-t border-[color:var(--border)] bg-[color:var(--card)]">
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 text-sm md:grid-cols-[minmax(0,1.35fr)_auto_auto] md:items-start sm:px-6">
        <div className="space-y-2">
          <p className="font-serif text-lg font-semibold text-[color:var(--brand)]">
            v-property
          </p>
          <p className="text-[color:var(--muted-foreground)]">
            v-property is a property listing and enquiry-forwarding platform
            focused on Limpopo/Vhembe.
          </p>
          <p className="text-xs text-[color:var(--muted-foreground)]">
            v-property operates as a portal / listing / enquiry-forwarding
            platform only. It is not the estate agent and does not negotiate or
            conclude property transactions on behalf of users.
          </p>
          <p className="text-xs text-[color:var(--muted-foreground)]">
            © {year} v-property
          </p>
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Information
          </p>
          <div className="flex flex-col gap-1.5">
            <Link
              href="/contact"
              className="font-medium text-[color:var(--brand)]"
            >
              Contact
            </Link>
            <Link
              href="/how-it-works"
              className="font-medium text-[color:var(--brand)]"
            >
              How It Works
            </Link>
            <Link
              href="/privacy"
              className="font-medium text-[color:var(--brand)]"
            >
              Privacy Notice
            </Link>
            <Link
              href="/terms"
              className="font-medium text-[color:var(--brand)]"
            >
              Terms of Use
            </Link>
            <Link
              href="/legal"
              className="font-medium text-[color:var(--brand)]"
            >
              Website Disclosures / Legal Information
            </Link>
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--muted-foreground)]">
            Contact
          </p>
          <div className="flex flex-col gap-1.5 text-[color:var(--foreground)]">
            <a
              href="mailto:info@sikhwarigroup.com"
              className="font-medium text-[color:var(--brand)]"
            >
              info@sikhwarigroup.com
            </a>
            <a
              href="tel:+27829974112"
              className="font-medium text-[color:var(--brand)]"
            >
              +27829974112
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
