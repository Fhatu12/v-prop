import Link from "next/link";

const navItems = [
  { label: "Buy", href: "/for-sale" },
  { label: "Rent", href: "/to-rent" },
  { label: "Areas", href: "/areas" },
  { label: "Commercial", href: "/commercial/for-sale" },
  { label: "Developments", href: "/developments" },
  { label: "Agents", href: "/estate-agents" },
];

export function SiteNav() {
  return (
    <header className="border-b border-[var(--border)] bg-white/90">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-[var(--brand)]"
        >
          v-property
        </Link>
        <nav className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-700 sm:gap-5">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-2 py-1 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
