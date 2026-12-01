import Link from "next/link";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { AccountMenu } from "./account-menu";

export const NAV_LINKS = [
  { href: "/search", label: "Find housing" },
  { href: "/host", label: "List your place" },
  { href: "/ponds", label: "Ponds" },
  { href: "/employers", label: "For employers" },
] as const;

/**
 * Site header. Transparent over the hero on the homepage (`overlay`), solid
 * elsewhere. Links are plain text; the only button is the primary action.
 */
export function Header({ overlay = false }: { overlay?: boolean }) {
  return (
    <header
      className={
        overlay
          ? "absolute inset-x-0 top-0 z-30 text-white"
          : "sticky top-0 z-30 border-b border-border bg-water/95 text-pond-ink backdrop-blur-sm"
      }
    >
      <div className="container-site flex h-16 items-center justify-between gap-6 md:h-20">
        <Logo inverted={overlay} />
        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={
                overlay
                  ? "text-[15px] text-white/90 underline-offset-4 hover:underline"
                  : "text-[15px] text-pond-ink underline-offset-4 hover:underline"
              }
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-5 md:flex">
          <AccountMenu inverted={overlay} />
        </div>
        <MobileNav inverted={overlay} />
      </div>
    </header>
  );
}
