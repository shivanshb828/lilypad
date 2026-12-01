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
        <p className="eyebrow text-white/80">Intern housing, handled</p>
        <LineReveal
          as="h1"
          immediate
          delay={0.55}
          lines={["Your summer place,", "verified and protected."]}
          className="mt-4 max-w-4xl font-display text-display-2xl text-white"
        />
        <p className="mt-6 max-w-xl text-lead text-white/85">
          Every host is a verified student. Every intern is verified by a company or a .edu. Lilypad
          holds your deposit and first month until you have moved in.
        </p>
        <div className="mt-10">
          <HeroSearch cities={cities} />
        </div>
      </div>
    </HeroReveal>
  );
}
