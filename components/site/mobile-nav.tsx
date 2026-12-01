"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu } from "lucide-react";
import { useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { buttonClassName } from "@/components/ui/button";
import { demo, useDemoStore } from "@/lib/demo/store";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/search", label: "Find housing" },
  { href: "/host", label: "List your place" },
  { href: "/ponds", label: "Ponds" },
  { href: "/employers", label: "For employers" },
  { href: "/about", label: "About" },
] as const;

const DASHBOARD = {
  tenant: { href: "/dashboard", label: "Dashboard" },
  host: { href: "/host/dashboard", label: "Host dashboard" },
  employer_admin: { href: "/employer", label: "Employer dashboard" },
} as const;

export function MobileNav({ inverted = false }: { inverted?: boolean }) {
  const [open, setOpen] = useState(false);
  const { session } = useDemoStore();
  const router = useRouter();
  const linkClass = "border-b border-border py-4 font-display text-display-sm text-pond-ink";

  return (
    <div className="md:hidden">
      <Sheet
        open={open}
        onOpenChange={setOpen}
        side="right"
        title="Menu"
        trigger={
          <button
            type="button"
            aria-label="Open menu"
            className={cn(
              "inline-flex size-10 items-center justify-center rounded-xs",
              inverted ? "text-white hover:bg-white/10" : "text-pond-ink hover:bg-moss-100",
            )}
          >
            <Menu className="size-5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        }
      >
        <nav aria-label="Mobile" className="flex flex-col">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={linkClass}>
              {l.label}
            </Link>
          ))}
          {session ? (
            <>
              <Link
                href={DASHBOARD[session.role].href}
                onClick={() => setOpen(false)}
                className={linkClass}
              >
                {DASHBOARD[session.role].label}
              </Link>
              <Link href="/inbox" onClick={() => setOpen(false)} className={linkClass}>
                Inbox
              </Link>
              <p className="mt-6 text-caption text-muted">Signed in as {session.fullName}</p>
              <button
                type="button"
                className={buttonClassName("secondary", "lg", "mt-3")}
                onClick={() => {
                  demo.signOut();
                  setOpen(false);
                  router.push("/");
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" onClick={() => setOpen(false)} className={linkClass}>
                Sign in
              </Link>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className={buttonClassName("primary", "lg", "mt-6")}
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </Sheet>
    </div>
  );
}
