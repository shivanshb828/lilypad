import { formatCentsExact } from "@/lib/format";
import { cn } from "@/lib/utils";

export type MoneyLine = { label: string; cents: number; muted?: boolean; note?: string };

/** Line-item table for checkout, receipts, and payouts. Always exact cents. */
export function MoneyBreakdown({
  lines,
  total,
  totalLabel = "Due today",
  className,
}: {
  lines: MoneyLine[];
  total: number;
  totalLabel?: string;
  className?: string;
}) {
  return (
    <dl className={cn("text-sm", className)}>
      {lines.map((l) => (
        <div
          key={l.label}
          className={cn("flex items-baseline justify-between gap-4 py-2", l.muted && "text-muted")}
        >
          <dt>
            {l.label}
            {l.note ? <span className="ml-2 text-caption text-muted">{l.note}</span> : null}
          </dt>
          <dd className="tabular-nums">
            {l.cents < 0 ? `-${formatCentsExact(-l.cents)}` : formatCentsExact(l.cents)}
          </dd>
        </div>
      ))}
      <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-border pt-3 text-base font-medium text-pond-ink">
        <dt>{totalLabel}</dt>
        <dd className="tabular-nums">{formatCentsExact(total)}</dd>
      </div>
    </dl>
  );
}
