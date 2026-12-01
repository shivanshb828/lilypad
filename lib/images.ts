/**
 * Placeholder photography. Every image in the app comes from this file so the
 * swap to real photos is one edit. All IDs were verified to resolve on
 * images.unsplash.com at scaffold time.
 *
 * Use `unsplash(id, { w })` for a sized URL. next/image remote patterns allow
 * images.unsplash.com (see next.config.ts).
 */
export type PlaceholderImage = { id: string; alt: string };

export function unsplash(id: string, opts: { w?: number; q?: number } = {}) {
  const w = opts.w ?? 1600;
  const q = opts.q ?? 80;
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=${q}`;
}

/** Interiors used for listing photos. Rotate through these for seed data. */
export const LISTING_IMAGES: PlaceholderImage[] = [
  {
    id: "1522708323590-d24dbb6b0267",
    alt: "Bright living room with large windows and a gray sofa",
  },
  { id: "1502672260266-1c1ef2d93688", alt: "Sunlit apartment with white walls and wood floors" },
  { id: "1484154218962-a197022b5858", alt: "Compact kitchen with open shelving" },
  { id: "1560448204-e02f11c3d0e2", alt: "Living room with a leather sofa and plants" },
  { id: "1556020685-ae41abfc9365", alt: "Bedroom with white linens and morning light" },
  { id: "1505693416388-ac5ce068fe85", alt: "Minimal bedroom with a wood headboard" },
  { id: "1536376072261-38c75010e6c9", alt: "Apartment living area with a dining table" },
  { id: "1567767292278-a4f21aa2d36e", alt: "Modern apartment interior with neutral tones" },
  { id: "1540518614846-7eded433c457", alt: "Bedroom with layered bedding and a window" },
  { id: "1554995207-c18c203602cb", alt: "Living room with a bookshelf and armchair" },
  { id: "1513694203232-719a280e022f", alt: "Loft interior with exposed brick" },
  { id: "1502005229762-cf1b2da7c5d6", alt: "Kitchen with marble counters" },
  { id: "1484101403633-562f891dc89a", alt: "Room with a desk by the window" },
  { id: "1588854337115-1c67d9247e4d", alt: "Bedroom with a rattan chair" },
  { id: "1600607687939-ce8a6c25118c", alt: "Living room with a fireplace" },
  { id: "1600566753086-00f18fb6b3ea", alt: "Open-plan living and dining room" },
  { id: "1502672023488-70e25813eb80", alt: "Apartment with a reading nook" },
  { id: "1460317442991-0ec209397118", alt: "Apartment with high ceilings" },
  { id: "1493663284031-b7e3aefcae8e", alt: "Living room with a round coffee table" },
  { id: "1507089947368-19c1da9775ae", alt: "Bedroom with a plant and bedside lamp" },
  { id: "1416331108676-a22ccb276e35", alt: "Dining area with pendant lights" },
  { id: "1512918728675-ed5a9ecdebfd", alt: "Living room with a white sofa" },
  { id: "1501183638710-841dd1904471", alt: "Living room with a gallery wall" },
  { id: "1586023492125-27b2c045efd7", alt: "Living room with green accents" },
  { id: "1583847268964-b28dc8f51f92", alt: "Bedroom with a wooden floor" },
  { id: "1598928506311-c55ded91a20c", alt: "Living room with a rug and sofa" },
  { id: "1565402170291-8491f14678db", alt: "Bright bedroom with white walls" },
  { id: "1555992336-03a23c7b20ee", alt: "Living room with a large window" },
  { id: "1571896349842-33c89424de2d", alt: "Hallway with hanging plants" },
  { id: "1560185007-cde436f6a4d0", alt: "Modern bedroom with a desk" },
  { id: "1560185127-6ed189bf02f4", alt: "Living room with a blue sofa" },
  { id: "1564013799919-ab600027ffc6", alt: "House with a front porch" },
  { id: "1555636222-cae831e670b3", alt: "Apartment with a sofa and artwork" },
  { id: "1591825729269-caeb344f6df2", alt: "Bedroom with a striped blanket" },
  { id: "1551882547-ff40c63fe5fa", alt: "Living room with floor-to-ceiling windows" },
  { id: "1564078516393-cf04bd966897", alt: "Kitchen with wooden cabinets" },
  { id: "1590490360182-c33d57733427", alt: "Living room with pale walls" },
  { id: "1536895058696-a69b1c7ba34f", alt: "Bedroom with a view" },
  { id: "1444723121867-7a241cacace9", alt: "Living room with a plant and sofa" },
  { id: "1524758631624-e2822e304c36", alt: "Living room with a wooden table" },
];

/** Exteriors and neighborhoods for city pages and the hero. */
export const CITY_IMAGES: Record<string, PlaceholderImage> = {
  "los-angeles": { id: "1580655653885-65763b2597d0", alt: "Los Angeles skyline at dusk" },
  "san-francisco": { id: "1501594907352-04cda38ebc29", alt: "Golden Gate Bridge in fog" },
  "san-jose": { id: "1449824913935-59a10b8d2000", alt: "Low-rise street in the South Bay" },
  berkeley: { id: "1486299267070-83823f5448dd", alt: "Tree-lined street with houses" },
  "new-york": { id: "1496442226666-8d4d0e62e6e9", alt: "Manhattan street at street level" },
  chicago: { id: "1494522358652-f30e61a60313", alt: "Chicago river and skyline" },
  "champaign-urbana": { id: "1523217582562-09d0def993a6", alt: "Brick house with a porch" },
};

/** Hero and marketing imagery. */
export const MARKETING_IMAGES = {
  hero: { id: "1512917774080-9991f1c4c750", alt: "Modern house with a garden at golden hour" },
  heroAlt: { id: "1600585154340-be6161a56a0c", alt: "House exterior with a green lawn" },
  protection: { id: "1600596542815-ffad4c1539a9", alt: "Front door of a house" },
  employers: { id: "1497366216548-37526070297c", alt: "Office interior with people at desks" },
  ponds: { id: "1543807535-eceef0bc6599", alt: "Friends in a shared living room" },
  building: { id: "1515263487990-61b07816b324", alt: "Apartment building facade" },
} satisfies Record<string, PlaceholderImage>;
