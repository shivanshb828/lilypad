import Link from "next/link";
import { Logo } from "./logo";

const LILYPAD = [
  { href: "/about", label: "About" },
  { href: "/guide", label: "Sublease guide" },
  { href: "/safety", label: "Safety" },
  { href: "/employers", label: "For employers" },
  { href: "/contact", label: "Contact" },
] as const;

const LEGAL = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
] as const;

export function Footer() {
  return (
    <footer className="border-t border-border bg-water">
      <div className="container-site grid gap-12 py-14 md:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Hop in. We&rsquo;ve got your summer covered.
          </p>
        </div>
        <FooterColumn title="Lilypad">
          {LILYPAD.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="hover:underline">
                {l.label}
              </Link>
            </li>
          ))}
        </FooterColumn>
        <FooterColumn title="Legal">
          {LEGAL.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="hover:underline">
                {l.label}
              </Link>
            </li>
          ))}
        </FooterColumn>
      </div>
      <div className="container-site flex flex-col gap-2 border-t border-border py-6 text-caption text-muted md:flex-row md:items-center md:justify-between">
        <p>Lilypad. Payments are held until move-in is confirmed; see Terms.</p>
        <p>
          Fair housing: listings and matching must comply with federal and state fair-housing law.
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow">{title}</p>
      <ul className="mt-4 space-y-2.5 text-[15px] text-pond-ink">{children}</ul>
    </div>
  );
}
