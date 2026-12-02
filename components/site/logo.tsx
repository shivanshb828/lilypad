import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Wordmark followed by the frog mark: "Lilypad [frog]". The mark is part of the
 * link, so it has empty alt text; the link's label names the destination. Bottom
 * aligned so the lily pad sits on the text baseline and the frog rises above it;
 * lifted 8px (no layout change) so the wordmark lines up with the header nav text.
 * Source art: public/brand/lilypad-frog.png (432x371, transparent, trimmed).
 */
export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Link
      href="/"
      className={cn(
        "relative -top-2 inline-flex items-end gap-1 justify-self-start font-display text-[1.625rem] leading-none tracking-tight md:text-[1.875rem]",
        inverted ? "text-white" : "text-pond-ink",
        className,
      )}
      aria-label="Lilypad home"
    >
      <span>Lilypad</span>
      <Image
        src="/brand/lilypad-frog.png"
        alt=""
        width={51}
        height={44}
        priority
        className="h-9 w-auto md:h-11"
      />
    </Link>
  );
}
