import { Placeholder } from "@/components/site/placeholder";

export const metadata = { title: "Find housing" };

export default function SearchPage() {
  return (
    <Placeholder
      eyebrow="Search"
      title="Search with list and map views is next."
      body="Filters for city, dates, price, amenities, room type, gender restriction, term, and radius. Map pins show price; clusters show count and lowest price."
      owner="marketplace-core"
    />
  );
}
