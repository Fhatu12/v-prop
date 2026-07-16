import Link from "next/link";
import { isAgentAuthenticated } from "@/lib/agent-auth-server";

const navItems = [
  { label: "Buy", href: "/for-sale" },
  { label: "Rent", href: "/to-rent" },
  { label: "Areas", href: "/areas/limpopo/vhembe" },
  { label: "Agents", href: "/estate-agents" },
  { label: "Contact", href: "/contact" },
];

export async function SiteNav() {
  const isAgentLoggedIn = await isAgentAuthenticated();

  return (
    <header className="border-b border-[color:var(--border)] bg-[color:var(--card)]/95 backdrop-blur">
      <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="space-y-0.5">
            <Link
              href="/"
              className="font-serif text-2xl font-semibold tracking-tight text-[color:var(--brand)]"
            >
              v-property
            </Link>
            <p className="text-xs text-[color:var(--muted-foreground)]">
              Limpopo / Vhembe property portal
            </p>
          </div>
          <nav className="order-3 flex w-full flex-wrap items-center gap-2 text-sm font-medium sm:order-2 sm:w-auto sm:flex-1 sm:justify-center sm:gap-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full px-3 py-1.5 text-[color:var(--foreground)] transition hover:bg-[color:var(--muted)] hover:text-[color:var(--brand)]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link
            href={isAgentLoggedIn ? "/agent" : "/agent/login"}
            className="order-2 rounded-full border border-[color:var(--border)] px-3 py-1.5 text-sm font-medium text-[color:var(--foreground)] transition hover:bg-[color:var(--muted)] sm:order-3"
          >
            {isAgentLoggedIn ? "Agent Portal" : "Agent Login"}
          </Link>
        </div>
      </div>
    </header>
  );
}
