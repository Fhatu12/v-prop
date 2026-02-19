import Link from "next/link";

type SiteFooterProps = {
  year: number;
};

export function SiteFooter({ year }: SiteFooterProps) {
  return (
    <footer className="mt-10 border-t border-[color:var(--border)] bg-[color:var(--card)]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-7 text-sm text-[color:var(--muted-foreground)] sm:px-6">
        <p className="font-medium text-[color:var(--foreground)]">
          Vhembe property listings — rural to semi-rural.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <span>© {year} v-property</span>
          <Link
            href="/privacy"
            className="hover:text-[color:var(--foreground)]"
          >
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-[color:var(--foreground)]">
            Terms
          </Link>
          <Link
            href="/disclaimer"
            className="hover:text-[color:var(--foreground)]"
          >
            Disclaimer
          </Link>
          <Link
            href="/contact"
            className="hover:text-[color:var(--foreground)]"
          >
            Contact
          </Link>
        </div>
      </div>
    </footer>
  );
}
