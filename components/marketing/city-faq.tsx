import { ChevronDown } from "lucide-react";

export type FaqItem = { q: string; a: string };

/** Native details/summary FAQ. No JS, keyboard reachable, no icon beyond the chevron. */
export function CityFaq({ items, heading }: { items: FaqItem[]; heading: string }) {
  return (
    <section className="container-site py-20 md:py-24" aria-labelledby="faq-heading">
      <div className="grid gap-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <p className="eyebrow">Questions</p>
          <h2 id="faq-heading" className="mt-3 font-display text-display-md">
            {heading}
          </h2>
        </div>
        <div className="md:col-span-8">
          <dl className="divide-y divide-border border-y border-border">
            {items.map((item) => (
              <details key={item.q} className="group py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-[17px] text-pond-ink marker:content-none focus-visible:outline-2 focus-visible:outline-pad [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="size-4 shrink-0 text-moss-600 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </summary>
                <p className="max-w-2xl pb-5 leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
