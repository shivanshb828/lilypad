import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { ClipReveal } from "@/components/motion";
import { CityHero, cityImage } from "@/components/marketing/city-hero";
import { CityListings } from "@/components/marketing/city-listings";
import { universityListings } from "@/components/marketing/city-stats";
import { getCity, getUniversity } from "@/lib/demo/data";
import { buttonClassName } from "@/components/ui/button";
import { SEED_CITIES, SEED_UNIVERSITIES } from "@/db/seed/data";

const CITIES = [...SEED_CITIES].sort((a, b) => a.sortOrder - b.sortOrder);

/**
 * Every city is prerendered from SEED_CITIES. For a slug that is not in the
 * seed, this makes the first request wait for the full render instead of
 * serving the fallback shell, so notFound() produces a real 404 status.
 */
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return SEED_UNIVERSITIES.map((u) => ({ slug: u.slug }));
}

export async function generateMetadata({ params }: PageProps<"/universities/[slug]">) {
  const { slug } = await params;
  const uni = getUniversity(slug);
  if (!uni) return { title: "University" };
  return {
    title: `Sublets near ${uni.shortName}`,
    description: `Verified summer sublets from ${uni.shortName} students in ${uni.city}, ${uni.state}. Verify with your ${uni.emailDomains.map((d) => `@${d}`).join(" or ")} address.`,
  };
}

export default async function UniversityPage({ params }: PageProps<"/universities/[slug]">) {
  const { slug } = await params;
  const uni = getUniversity(slug);
  if (!uni) notFound();

  const city = uni.citySlug ? getCity(uni.citySlug) : undefined;
  const listings = universityListings(slug, uni.citySlug);
  const shown = listings.slice(0, 8);
  const searchHref = city ? `/search?city=${city.slug}` : "/search";
  const domains = uni.emailDomains.map((d) => `@${d}`);

  return (
    <>
      <Header />
      <main>
        <CityHero
          eyebrow={`${uni.city}, ${uni.state}`}
          titleLines={["Summer sublets", `near ${uni.shortName}.`]}
          description={
            city
              ? `${uni.name} students sublet their places from late spring. ${city.description}`
              : `${uni.name} is a feeder school: its students intern in every Lilypad launch city, and the ones staying in ${uni.city} for the summer list here too.`
          }
          image={cityImage(uni.citySlug ?? "")}
          searchHref={searchHref}
          searchLabel={
            city ? `Find a place in ${city.neighborhood ?? city.name}` : "Browse all cities"
          }
          breadcrumb={[
            { href: "/", label: "Lilypad" },
            ...(city ? [{ href: `/cities/${city.slug}`, label: city.name }] : []),
            { href: `/universities/${slug}`, label: uni.shortName },
          ]}
        />

        <section className="container-site pb-16 md:pb-24" aria-labelledby="verify-heading">
          <ClipReveal direction="up" duration={0.8}>
            <div className="grid gap-6 border-y border-border py-8 md:grid-cols-12 md:items-center">
              <div className="md:col-span-8">
                <p className="eyebrow">Verification</p>
                <h2 id="verify-heading" className="mt-2 font-display text-display-sm">
                  Verify with your {domains.join(" or ")} address.
                </h2>
                <p className="mt-2 max-w-2xl text-muted">
                  A one-time code to that address marks you a verified {uni.shortName} student.
                  Hosts need it to publish; tenants need it, or an employer invite, to message and
                  book.
                </p>
              </div>
              <div className="md:col-span-4 md:justify-self-end">
                <Link href="/login" className={buttonClassName("secondary", "md")}>
                  Sign in with a .edu email
                </Link>
              </div>
            </div>
          </ClipReveal>
        </section>

        <CityListings
          listings={shown}
          total={listings.length}
          placeName={city ? (city.neighborhood ?? city.name) : uni.city}
          searchHref={searchHref}
          heading={
            city
              ? `Places near the ${uni.shortName} campus.`
              : `Places listed by ${uni.shortName} students.`
          }
        />

        <section className="container-site py-20 md:py-24" aria-labelledby="city-link-heading">
          <p className="eyebrow">{city ? "The city" : "Cities"}</p>
          <h2 id="city-link-heading" className="mt-3 font-display text-display-md">
            {city ? `More about ${city.neighborhood ?? city.name}` : "Where the internships are"}
          </h2>
          {city ? (
            <>
              <p className="mt-4 max-w-2xl text-muted">{city.description}</p>
              <Link
                href={`/cities/${city.slug}`}
                className={buttonClassName("secondary", "md", "mt-6")}
              >
                Intern housing in {city.name}
              </Link>
            </>
          ) : (
            <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-[17px]">
              {CITIES.map((c) => (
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
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
