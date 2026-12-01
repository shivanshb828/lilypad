import { Placeholder } from "@/components/site/placeholder";

export const metadata = { title: "List your place" };

export default function HostPage() {
  return (
    <Placeholder
      eyebrow="For hosts"
      title="Listing creation lands here."
      body="Photos, address, dates, original and sublet price, room type, beds, baths, furnished, amenities, gender restriction, and house rules."
      owner="marketplace-core"
    />
  );
}
