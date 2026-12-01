import { cn } from "@/lib/utils";

/** Initials-only avatar. No photos in the demo; keeps the UI calm. */
export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  const sizes = {
    sm: "size-8 text-[12px]",
    md: "size-10 text-[14px]",
    lg: "size-14 text-[18px]",
  } as const;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-pad-mist font-medium text-pad-deep",
        sizes[size],
        className,
      )}
    >
      {initials}
    </span>
  );
}
