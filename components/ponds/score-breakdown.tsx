import { COMPONENT_ORDER, describeCompatibility, type ScoreBreakdown } from "@/lib/matching";
import { cn } from "@/lib/utils";

const NOT_APPLICABLE: Partial<Record<keyof ScoreBreakdown, string>> = {
  commute: "Scored once a unit is chosen",
};

/** Integer 0 to 100, with the denominator spelled out for screen readers. */
export function ScoreValue({
  score,
  label = "Match",
  size = "md",
  className,
}: {
  score: number;
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: "text-[1.375rem]",
    md: "text-display-sm",
    lg: "text-display-md",
  } as const;
  return (
    <p className={cn("flex items-baseline gap-1.5", className)}>
      <span className="sr-only">
        {label} score {score} out of 100
      </span>
      <span
        aria-hidden="true"
        className={cn("rounded-xs bg-leap-lime px-1.5 font-display text-pond-ink", sizes[size])}
      >
        {score}
      </span>
      <span aria-hidden="true" className="text-caption text-muted">
        of 100
      </span>
    </p>
  );
}

/**
 * Component-by-component explanation. Shows each component's points out of
 * its weight and the privacy-safe phrase from describeCompatibility. Never
 * shows anyone's raw answers.
 */
export function ScoreBreakdownList({
  breakdown,
  className,
}: {
  breakdown: ScoreBreakdown;
  className?: string;
}) {
  const notes = new Map(describeCompatibility(breakdown).map((n) => [n.key, n]));
  return (
    <ul className={cn("divide-y divide-border border-y border-border", className)}>
      {COMPONENT_ORDER.map((key) => {
        const c = breakdown[key];
        const note = notes.get(key);
        return (
          <li
            key={key}
            className="grid grid-cols-[7rem_4rem_1fr] items-baseline gap-3 py-2 text-sm"
          >
            <span className="text-pond-ink">{c.label}</span>
            <span className="text-muted tabular-nums">
              {c.applicable ? `${Math.round(c.points)} of ${c.weight}` : "--"}
            </span>
            <span
              className={cn(
                "text-muted",
                note?.level === "strong" && "text-pad-deep",
                note?.level === "weak" && "text-lotus-deep",
              )}
            >
              {c.applicable ? note?.text : (NOT_APPLICABLE[key] ?? "Not applicable")}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
