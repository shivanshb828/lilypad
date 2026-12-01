import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { ClipReveal } from "@/components/motion";
import { CityHero, cityImage } from "@/components/marketing/city-hero";
import { CityListings } from "@/components/marketing/city-listings";
import { CityFaq, type FaqItem } from "@/components/marketing/city-faq";
import { cityStats } from "@/components/marketing/city-stats";
import { getCity } from "@/lib/demo/data";
import { formatCents, formatDateRange } from "@/lib/format";
import { SEED_CITIES, type SeedCity } from "@/db/seed/data";

const CITIES = [...SEED_CITIES].sort((a, b) => a.sortOrder - b.sortOrder);

/**
 * Every city is prerendered from SEED_CITIES. For a slug that is not in the
 * seed, this makes the first request wait for the full render instead of
 * serving the fallback shell, so notFound() produces a real 404 status.
 */
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return CITIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/cities/[slug]">) {
  const { slug } = await params;
  const city = getCity(slug);
  if (!city) return { title: "City" };
  const stats = cityStats(slug);
  return {
    title: `Intern housing in ${placeName(city)}`,
    description: `${stats.count} verified summer sublets in ${placeName(city)}${
      stats.medianPriceCents ? `, median ${formatCents(stats.medianPriceCents)} a month` : ""
    }. ${city.description}`,
  };
}

function placeName(city: SeedCity) {
  return city.neighborhood ? `${city.neighborhood}, ${city.name}` : city.name;
}

function buildFaq(city: SeedCity, stats: ReturnType<typeof cityStats>): FaqItem[] {
  const uniNames = stats.universities.map((u) => u.shortName);
  const earliest = stats.listings.map((l) => l.availableFrom).sort()[0];
  const latest = stats.listings
    .map((l) => l.availableTo)
    .sort()
    .at(-1);
  const name = city.neighborhood ?? city.name;
  return [
    {
      q: `How far are these places from campus?`,
      a:
        uniNames.length > 0
          ? `${city.description.split(". ")[0]}. Every listing shows its neighborhood and the nearest campus (${uniNames.join(", ")}); the exact address is shown after a host accepts your request.`
          : `${city.description.split(". ")[0]}. Listings show their neighborhood and the nearest transit; the exact address is shown after a host accepts your request.`,
    },
    {
      q: `What does a summer sublet in ${name} cost?`,
      a:
        stats.count > 0 && stats.minPriceCents && stats.maxPriceCents && stats.medianPriceCents
          ? `The ${stats.count} places listed right now run from ${formatCents(stats.minPriceCents)} to ${formatCents(stats.maxPriceCents)} a month, with a median of ${formatCents(stats.medianPriceCents)}. Most hosts list below their own rent because the place would otherwise sit empty; the card shows the original rent next to the sublet price.`
          : `Nothing is listed in ${name} yet, so there is no price to quote. Hosts here usually list below their own rent because the place would otherwise sit empty.`,
    },
    {
      q: "When should I book?",
      a:
        earliest && latest
          ? `Listings here cover ${formatDateRange(earliest, latest)}. Hosts publish from late spring once their own plans are set, and the best-located whole units go within a couple of weeks. Request as soon as your start date is confirmed; a host has 48 hours to respond and nothing is charged until they accept.`
          : `Hosts publish from late spring once their own plans are set. Request as soon as your start date is confirmed; a host has 48 hours to respond and nothing is charged until they accept.`,
    },
    {
      q: "How does payment protection work?",
      a: "You pay the deposit and first month through Lilypad, plus a 6% fee on rent that is shown before you pay. Lilypad holds the money until you confirm you have moved in, or 48 hours pass after check-in with no dispute. Then the host is paid. Later months are charged automatically and the deposit comes back seven days after check-out unless the host files a damage claim.",
    },
  ];
}

export default async function CityPage({ params }: PageProps<"/cities/[slug]">) {
  const { slug } = await params;
  const city = getCity(slug);
  if (!city) notFound();

  const stats = cityStats(slug);
  const shown = stats.listings.slice(0, 8);
  const others = CITIES.filter((c) => c.slug !== slug);
  const searchHref = `/search?city=${slug}`;
  const statItems = [
    stats.count > 0 ? { label: "Listings available", value: String(stats.count) } : null,
    stats.medianPriceCents
      ? { label: "Median monthly rent", value: formatCents(stats.medianPriceCents) }
      : null,
    stats.universities.length > 0
      ? { label: "Universities nearby", value: String(stats.universities.length) }
      : null,
  ].filter((x): x is { label: string; value: string } => x !== null);

  return (
    <>
      <Header />
      <main>
        <CityHero
          eyebrow={`${city.name}, ${city.state}`}
          titleLines={
            city.neighborhood
              ? ["Intern housing in", `${city.neighborhood}, ${city.name}.`]
              : ["Intern housing in", `${city.name}.`]
          }
          description={city.description}
          image={cityImage(slug)}
          searchHref={searchHref}
          searchLabel={`Find a place in ${city.neighborhood ?? city.name}`}
          breadcrumb={[
            { href: "/", label: "Lilypad" },
            { href: "/search", label: "Cities" },
            { href: `/cities/${slug}`, label: city.name },
          ]}
        />

        {statItems.length > 0 ? (
          <section className="container-site pb-16 md:pb-24" aria-label="Numbers for this city">
            <ClipReveal direction="up" duration={0.8}>
              <dl className="grid gap-8 border-y border-border py-8 sm:grid-cols-3">
                {statItems.map((s) => (
                  <div key={s.label}>
                    <dt className="eyebrow">{s.label}</dt>
                    <dd className="mt-2 font-display text-display-md text-pond-ink">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </ClipReveal>
          </section>
        ) : null}

        <CityListings
          listings={shown}
          total={stats.count}
          placeName={city.neighborhood ?? city.name}
          searchHref={searchHref}
          heading={`Places near your office in ${city.name}.`}
        />

        <section className="container-site py-20 md:py-24" aria-labelledby="nearby-heading">
          <div className="grid gap-12 md:grid-cols-12">
            <div className="md:col-span-6">
              <p className="eyebrow">Nearby universities</p>
              <h2 id="nearby-heading" className="mt-3 font-display text-display-md">
                Hosts here are students at
              </h2>
              {stats.universities.length > 0 ? (
                <ul className="mt-6 divide-y divide-border border-y border-border">
                  {stats.universities.map((u) => (
                    <li key={u.slug}>
                      <Link
                        href={`/universities/${u.slug}`}
                        className="group flex items-baseline justify-between gap-6 py-4"
                      >
                        <span className="text-[17px] text-pond-ink group-hover:text-water-iris group-hover:underline group-hover:underline-offset-4">
                          {u.name}
                        </span>
                        <span className="shrink-0 text-caption text-muted">
                          {u.city}, {u.state}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-6 text-muted">
                  No university is listed for {city.name} yet; hosts here verify with any .edu
                  address.
                </p>
              )}
            </div>
            <div className="md:col-span-5 md:col-start-8">
              <p className="eyebrow">Who hires here</p>
              <h2 className="mt-3 font-display text-display-md">Employers with an office</h2>
              {stats.companies.length > 0 ? (
                <p className="mt-6 text-[17px] leading-relaxed text-muted">
                  {stats.companies
                    .map((c) => {
                      const offices = c.offices.filter((o) => o.citySlug === slug);
                      return `${c.name} (${offices.map((o) => o.name).join(", ")})`;
                    })
                    .join("; ")}
                  . Their interns arrive verified, with a housing stipend that is applied at
                  checkout.
                </p>
              ) : (
                <p className="mt-6 text-[17px] leading-relaxed text-muted">
                  No employer partner has an office in {city.name} yet. Interns here verify with an
                  offer letter or a .edu address.
                </p>
              )}
              <Link
                href="/employers"
                className="mt-4 inline-block text-[15px] text-water-iris underline-offset-4 hover:underline"
              >
                How employer partnerships work
              </Link>
            </div>
          </div>
        </section>

        <CityFaq
          heading={`Subletting in ${city.neighborhood ?? city.name}, answered.`}
          items={buildFaq(city, stats)}
        />

        <section className="container-site pb-24 md:pb-32" aria-labelledby="other-cities-heading">
          <p className="eyebrow">Other cities</p>
          <h2 id="other-cities-heading" className="mt-3 font-display text-display-md">
            Interning somewhere else?
          </h2>
          <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-[17px]">
            {others.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/cities/${c.slug}`}
                  className="text-pond-ink underline-offset-4 hover:text-water-iris hover:underline"
                >
                  {c.neighborhood ? `${c.neighborhood}, ${c.name}` : c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </>
  );
}
