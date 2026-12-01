import { Header } from "@/components/site/header";
import { Hero } from "@/components/marketing/hero";
import { FeaturedListings } from "@/components/marketing/featured-listings";
import { CoverageSection } from "@/components/marketing/coverage-section";
import { SEED_CITIES } from "@/db/seed/data";

export default function HomePage() {
  const cities = SEED_CITIES.filter((c) => c.isLaunchCity).sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );
  return (
    <div className="relative">
      <Header overlay />
      <main id="main">
        <Hero cities={cities} />
        <CoverageSection />
        <FeaturedListings />
      </main>
    </div>
  );
}
