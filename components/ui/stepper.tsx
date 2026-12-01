import { cn } from "@/lib/utils";

/** Horizontal step indicator for multi-step forms. Current step is announced via aria-current. */
export function Stepper({
  steps,
  current,
  className,
}: {
  steps: string[];
  current: number;
  className?: string;
}) {
  return (
    <ol className={cn("flex flex-wrap gap-x-6 gap-y-2", className)} aria-label="Progress">
      {steps.map((label, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo";
        return (
          <li
            key={label}
            aria-current={state === "current" ? "step" : undefined}
            className="flex items-center gap-2 text-sm"
          >
            <span
              className={cn(
                "inline-flex size-6 items-center justify-center rounded-full border text-[12px] font-medium",
                state === "done" && "border-pad-deep bg-pad-deep text-white",
                state === "current" && "border-pad-deep text-pad-deep",
                state === "todo" && "border-border-strong text-muted",
              )}
            >
              {i + 1}
            </span>
            <span className={cn(state === "todo" ? "text-muted" : "text-pond-ink")}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
