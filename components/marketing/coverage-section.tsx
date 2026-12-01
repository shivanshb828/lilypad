import { ClipReveal, LineReveal } from "@/components/motion";
import { CoverageMap, type CoverageCity } from "./coverage-map";
import { SEED_CITIES } from "@/db/seed/data";
import { listingCountByCity } from "@/lib/demo/data";

export function CoverageSection() {
  const counts = listingCountByCity();
  const cities: CoverageCity[] = SEED_CITIES.map((c) => ({
    slug: c.slug,
    name: c.neighborhood ? `${c.name}` : c.name,
    state: c.state,
    lat: c.lat,
    lng: c.lng,
    count: counts.get(c.slug) ?? 0,
  }));

  return (
    <section className="container-site py-20 md:py-28" aria-labelledby="coverage-heading">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <LineReveal
          as="h2"
          lines={["Where we are this summer."]}
          className="font-display text-display-lg"
        />
        <h2 id="coverage-heading" className="sr-only">
          Cities with listings
        </h2>
      </div>
      <ClipReveal direction="up" duration={0.9} className="mt-10">
        <CoverageMap cities={cities} />
      </ClipReveal>
    </section>
  );
}
