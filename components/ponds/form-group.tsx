import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Fieldset for a group of radios or checkboxes: a visible legend, an
 * optional hint, and an error with role="alert". The child receives the
 * legend id for aria-labelledby.
 */
export function FormGroup({
  legend,
  hint,
  error,
  className,
  children,
}: {
  legend: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  children: (ids: { labelledBy: string; describedBy?: string }) => ReactNode;
}) {
  const id = useId();
  const legendId = `${id}-legend`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;
  return (
    <fieldset className={cn("flex flex-col gap-3", className)} aria-describedby={describedBy}>
      <legend id={legendId} className="mb-3 text-sm font-medium text-pond-ink">
        {legend}
      </legend>
      {children({ labelledBy: legendId, describedBy })}
      {hint ? (
        <p id={hintId} className="text-caption text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-caption text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
