import Link from "next/link";
import { Logo } from "./logo";
import { SEED_CITIES } from "@/db/seed/data";

const COMPANY = [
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
      <div className="container-site grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Verified summer housing for interns, and a safe way for students to sublet. Lilypad
            holds payments until move-in is confirmed. We are not a bank or an escrow agent; see
            Terms for how payment protection works.
          </p>
        </div>
        <FooterColumn title="Cities">
          {SEED_CITIES.filter((c) => c.isLaunchCity).map((c) => (
            <li key={c.slug}>
              <Link href={`/cities/${c.slug}`} className="hover:underline">
                {c.neighborhood ? `${c.neighborhood}, ${c.name}` : c.name}
              </Link>
            </li>
          ))}
        </FooterColumn>
        <FooterColumn title="Lilypad">
          {COMPANY.map((l) => (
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
        <p>Lilypad. Payments are processed by Stripe in test mode during the pilot.</p>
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
