"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { AccountMenu } from "./account-menu";
import { cn } from "@/lib/utils";

export const NAV_LINKS = [
  { href: "/search", label: "Find housing" },
  { href: "/host", label: "List your place" },
  { href: "/ponds", label: "Ponds" },
  { href: "/employers", label: "For employers" },
  { href: "/about", label: "About" },
] as const;

/**
 * Site header, fixed to the top of every page. With `overlay` (homepage) it
 * starts transparent (the hero image is inset at rest, so the cream page
 * shows behind the header) and becomes a cream bar with a hairline once the
 * page scrolls. Elsewhere it is always the cream bar.
 * Pages without `overlay` get top padding from `.page-offset`.
 */
export function Header({ overlay = false }: { overlay?: boolean }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [overlay]);

  const transparent = overlay && !scrolled;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,color] duration-300 motion-reduce:transition-none",
          transparent
            ? "border-b border-transparent bg-transparent text-pond-ink"
            : "border-b border-border bg-water/90 text-pond-ink backdrop-blur-md",
        )}
      >
        <div className="container-site grid h-16 grid-cols-[1fr_auto_1fr] items-center md:h-[4.5rem]">
          <Logo />
          <Suspense fallback={<NavLinks pathname="" />}>
            <ActiveNavLinks />
          </Suspense>
          <div className="hidden items-center justify-end gap-5 md:flex">
            <AccountMenu />
          </div>
          <div className="col-start-3 flex justify-end md:hidden">
            <MobileNav />
          </div>
        </div>
      </header>
      {overlay ? null : <div aria-hidden="true" className="h-16 md:h-[4.5rem]" />}
    </>
  );
}

function ActiveNavLinks() {
  const pathname = usePathname();
  return <NavLinks pathname={pathname} />;
}

function NavLinks({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
      {NAV_LINKS.map((l) => {
        const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative text-[15px] transition-colors",
              "text-pond-ink/80 hover:text-pond-ink",
              active && "text-pond-ink",
              "after:absolute after:inset-x-0 after:-bottom-1.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 hover:after:scale-x-100 motion-reduce:after:transition-none",
              active && "after:scale-x-100",
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
