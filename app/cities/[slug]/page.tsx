import { notFound } from "next/navigation";
import { Placeholder } from "@/components/site/placeholder";
import { SEED_CITIES, getSeedCity } from "@/db/seed/data";

export function generateStaticParams() {
  return SEED_CITIES.map((c) => ({ slug: c.slug }));
}

export default async function CityPage({ params }: PageProps<"/cities/[slug]">) {
  const { slug } = await params;
  const city = getSeedCity(slug);
  if (!city) notFound();
  return (
    <Placeholder
      eyebrow={`${city.state}`}
      title={`Intern housing in ${city.neighborhood ? `${city.neighborhood}, ` : ""}${city.name}.`}
      body={city.description}
      owner="marketplace-core"
    />
  );
}
