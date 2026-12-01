import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type TagTone = "neutral" | "green" | "pink";

const tones: Record<TagTone, string> = {
  neutral: "border-border text-muted",
  green: "border-pad/40 bg-pad-mist text-pad-deep",
  pink: "border-lotus/60 bg-petal text-lotus-deep",
};

/**
 * Small square-cornered label for facts (room type, "Group-friendly",
 * "Verified intern"). Use sparingly; it is not a pill and not decoration.
 */
export function Tag({
  className,
  tone = "neutral",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: TagTone }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-xs border px-2 text-[12px] leading-none font-medium tracking-wide",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
