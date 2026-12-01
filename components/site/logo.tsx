import Link from "next/link";
import { cn } from "@/lib/utils";

/** Wordmark. Serif, no icon. */
export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Link
      href="/"
      className={cn(
        "font-display text-[1.45rem] leading-none tracking-tight",
        inverted ? "text-white" : "text-pond-ink",
        className,
      )}
      aria-label="Lilypad home"
    >
      Lilypad
    </Link>
  );
}
