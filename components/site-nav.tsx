import Link from "next/link";
import { isAgentAuthenticated } from "@/lib/agent-auth-server";

const navItems = [
  { label: "Buy", href: "/for-sale" },
  { label: "Rent", href: "/to-rent" },
  { label: "Areas", href: "/areas/limpopo/vhembe" },
  { label: "Commercial", href: "/commercial/for-sale" },
  { label: "Developments", href: "/developments" },
  { label: "Agents", href: "/estate-agents" },
];

export async function SiteNav() {
  const isAgentLoggedIn = await isAgentAuthenticated();

  return (
    <header className="border-b border-[color:var(--border)] bg-[color:var(--card)]">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <Link
          href="/"
          className="font-serif text-2xl font-semibold tracking-tight text-[color:var(--primary)]"
        >
          v-property
        </Link>
        <nav className="flex flex-wrap items-center gap-2 text-sm font-medium text-[color:var(--muted-foreground)] sm:gap-4">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-1.5 transition hover:bg-[color:var(--muted)] hover:text-[color:var(--foreground)]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href={isAgentLoggedIn ? "/agent" : "/agent/login"}
            className="rounded-md px-3 py-1.5 transition hover:bg-[color:var(--muted)] hover:text-[color:var(--foreground)]"
          >
            {isAgentLoggedIn ? "Agent Portal" : "Agent login"}
          </Link>
        </nav>
      </div>
    </header>
  );
}
