import Link from "next/link";
import { CartLink } from "./cart-link";

const NAV = [
  { href: "/loterias", label: "Loterias" },
  { href: "/#como-funciona", label: "Como funciona" },
  { href: "/conta", label: "Minha conta" },
  { href: "/backoffice", label: "Backoffice" },
];

export function SiteHeader() {
  return (
    <header className="border-b border-rule bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Link href="/" className="display text-[1.35rem] tracking-tight text-ink">
          Global Lottery
        </Link>
        <nav aria-label="Principal" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.95rem]">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="text-ink-soft hover:text-ink">
              {item.label}
            </Link>
          ))}
          <CartLink />
        </nav>
      </div>
    </header>
  );
}
