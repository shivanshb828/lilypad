import { HeroReveal, LineReveal } from "@/components/motion";
import { MARKETING_IMAGES, unsplash } from "@/lib/images";
import { HeroSearch } from "./hero-search";
import type { SeedCity } from "@/db/seed/data/types";

export function Hero({ cities }: { cities: SeedCity[] }) {
  return (
    <HeroReveal
      src={unsplash(MARKETING_IMAGES.hero.id, { w: 2400 })}
      alt={MARKETING_IMAGES.hero.alt}
    >
      <div className="container-site pt-32 pb-10 text-white md:pb-16">
        <LineReveal
          as="h1"
          immediate
          delay={0.55}
          lines={["Hop in.", "We’ve got your summer covered."]}
          className="max-w-5xl font-display text-display-2xl text-white"
        />
        <div className="mt-10">
          <HeroSearch cities={cities} />
        </div>
      </div>
    </HeroReveal>
  );
}
