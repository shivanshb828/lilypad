"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { buttonClassName } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/search", label: "Find housing" },
  { href: "/host", label: "List your place" },
  { href: "/ponds", label: "Ponds" },
  { href: "/employers", label: "For employers" },
  { href: "/login", label: "Sign in" },
] as const;

export function MobileNav({ inverted = false }: { inverted?: boolean }) {
  const [open, setOpen] = useState(false);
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
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="border-b border-border py-4 font-display text-display-sm text-pond-ink"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/login"
            onClick={() => setOpen(false)}
            className={buttonClassName("primary", "lg", "mt-6")}
          >
            Get started
          </Link>
        </nav>
      </Sheet>
    </div>
  );
}
