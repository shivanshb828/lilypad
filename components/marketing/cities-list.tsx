import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ClipReveal } from "@/components/motion";
import { SEED_CITIES, SEED_LISTINGS } from "@/db/seed/data";

export function CitiesList() {
  const cities = SEED_CITIES.filter((c) => c.isLaunchCity).sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );
  const counts = new Map<string, number>();
  for (const l of SEED_LISTINGS) counts.set(l.citySlug, (counts.get(l.citySlug) ?? 0) + 1);

  return (
    <section className="container-site py-24 md:py-32" aria-labelledby="cities-heading">
      <p className="eyebrow">Launch cities</p>
      <h2 id="cities-heading" className="mt-3 max-w-xl font-display text-display-lg">
        Where the internships are.
      </h2>
      <ul className="mt-12 divide-y divide-border border-y border-border">
        {cities.map((c, i) => {
          const count = counts.get(c.slug) ?? 0;
          return (
            <li key={c.slug}>
              <ClipReveal direction="up" duration={0.7} delay={i * 0.04}>
                <Link
                  href={`/cities/${c.slug}`}
                  className="group flex items-baseline justify-between gap-6 py-5 md:py-6"
                >
                  <span className="font-display text-display-md text-pond-ink transition-colors group-hover:text-pad">
                    {c.neighborhood ? `${c.neighborhood}` : c.name}
                    {c.neighborhood ? <span className="text-moss-400">, {c.name}</span> : null}
                  </span>
                  <span className="flex shrink-0 items-center gap-3 text-sm text-muted">
                    {count} {count === 1 ? "listing" : "listings"}
                    <ArrowUpRight
                      className="size-4 text-moss-400 transition-colors group-hover:text-lotus-deep"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </ClipReveal>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
