import { Header } from "@/components/site/header";
import { Hero } from "@/components/marketing/hero";
import { Differentiators } from "@/components/marketing/differentiators";
import { FeaturedListings } from "@/components/marketing/featured-listings";
import { CitiesList } from "@/components/marketing/cities-list";
import { HostsSection } from "@/components/marketing/hosts-section";
import { EmployersCta } from "@/components/marketing/employers-cta";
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
        <Differentiators />
        <FeaturedListings />
        <CitiesList />
        <HostsSection />
        <EmployersCta />
      </main>
    </div>
  );
}
