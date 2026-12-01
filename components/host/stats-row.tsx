export type Stat = { label: string; value: string; note?: string };

/** Four plain numbers with eyebrow labels. No icons, no cards. */
export function StatsRow({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-8 border-y border-border py-6 md:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label}>
          <dt className="eyebrow">{s.label}</dt>
          <dd className="mt-2 font-display text-display-md text-pond-ink tabular-nums">
            {s.value}
          </dd>
          {s.note ? <dd className="mt-1 text-caption text-muted">{s.note}</dd> : null}
        </div>
      ))}
    </dl>
  );
}
