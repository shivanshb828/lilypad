/**
 * Photography. Every image in the app comes from this file so the swap to real
 * photos is one edit. Unsplash IDs were verified to resolve on
 * images.unsplash.com at scaffold time. Real photos from Lilypad hosts live in
 * public/photos and use their public path ("/photos/...") as the id.
 *
 * Use `unsplash(id, { w })` for a sized URL; a local path is returned as is and
 * next/image sizes it. next/image remote patterns allow images.unsplash.com
 * (see next.config.ts).
 */
export type PlaceholderImage = { id: string; alt: string };

export function unsplash(id: string, opts: { w?: number; q?: number } = {}) {
  if (id.startsWith("/")) return id;
  const w = opts.w ?? 1600;
  const q = opts.q ?? 80;
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=${q}`;
}

/**
 * Student housing interiors: dorm-style bedrooms, desks, loft and bunk beds,
 * small shared flats. Seed listings take every photo from this set so the
 * catalog reads as student sublets.
 */
export const STUDENT_LISTING_IMAGES: PlaceholderImage[] = [
  {
    id: "1767258274212-bfe8c3ec50e0",
    alt: "Student bedroom with a desk, posters, and a wall banner",
  },
  { id: "1504390747618-f9ea2a96c487", alt: "Dorm desk with a hutch, monitor, and laptop" },
  { id: "1722942116153-ee3aa0fc2153", alt: "Loft bed over a desk in a small white room" },
  { id: "1555854877-bab0e564b8d5", alt: "Metal bunk bed beside a bright window" },
  { id: "1463620910506-d0458143143e", alt: "Bedroom with a desk and monitor by the window" },
  { id: "1673970303139-72fafe11bc93", alt: "Small studio with a desk, a fridge, and a plant" },
  { id: "1486304873000-235643847519", alt: "Compact room with a desk, wall shelves, and a guitar" },
  { id: "1506664453913-f326aa81f54d", alt: "Single bed and a wooden desk in a sunlit room" },
  { id: "1674162406360-df5ec5eb97e4", alt: "Study desk with a globe, an open book, and a radio" },
  { id: "1787784543094-38d1ad52db3a", alt: "Metal bunk bed beside a desk and office chair" },
  { id: "1522079185018-c7dfc98897c2", alt: "Twin bed with pillows under a window" },
  {
    id: "1769311484091-3f3dffeff5be",
    alt: "Student room with a desk, a yellow chair, and luggage",
  },
  { id: "1555930112-0159bcdc3fe5", alt: "Desk with a laptop under a window next to a twin bed" },
  { id: "1778835548903-4c22d991bec6", alt: "White desk with plants, a lamp, and a pinboard" },
  {
    id: "1530334580314-1e7a340426a0",
    alt: "Narrow bedroom with a metal bed frame and blue sheets",
  },
  { id: "1772944780860-e99bd902d59a", alt: "Desk with a globe and a plant, two stools, and a fan" },
  {
    id: "1761323612470-b8de857169e1",
    alt: "Desk and chair by a window with a lamp, next to a bed",
  },
  { id: "1535186696008-7cba739a3103", alt: "Small shared kitchen with a stove and open shelves" },
  { id: "1628746234641-28eb583a51b4", alt: "Small bedroom with a twin bed, a desk, and a window" },
  { id: "1774578341940-6b853bd43df5", alt: "Desk with framed prints and a plant" },
  { id: "1564273795917-fe399b763988", alt: "Bed with string lights and a round mirror above it" },
  { id: "1767800766055-1cdbd2e351b9", alt: "Shared room with two desks and two computer setups" },
  { id: "1632119289059-793dd347950f", alt: "Bedroom with a desk, wall shelves, and a plant" },
  { id: "1781249144056-ec397e444dfa", alt: "Single bed in a small room with a window" },
  { id: "1774628876934-aefd2199f733", alt: "Desk with art supplies under a window" },
  { id: "1571474039046-42bc4e7f4b98", alt: "Dorm desk with built-in shelves and a teal chair" },
  { id: "1568495248636-6432b97bd949", alt: "Bed beside tall windows with a city view" },
  { id: "1782898623015-ed31d9c01c7c", alt: "Corner desk with a white chair" },
  { id: "1616486232086-81d47190669a", alt: "Bedroom with a gallery wall and an orange blanket" },
  { id: "1776348065117-02285a905b0b", alt: "Studio with a desk, a bed, and a bookshelf" },
  { id: "1552189864-e05b02af1697", alt: "Loft bedroom with brick walls and tall windows" },
  { id: "1786886393825-a2aff98f5f0a", alt: "Bed beside a desk with a laptop" },
  { id: "1509481799743-a6a536be8100", alt: "Small bedroom with string lights over the window" },
  { id: "1758060215425-303300b1c7e2", alt: "Bright bedroom with a desk and a wall map" },
  { id: "1709805619372-40de3f158e83", alt: "Room with wooden bunk beds and a window" },
  {
    id: "1787784543058-75c1da319238",
    alt: "Bedroom with a desk chair and a potted plant by the window",
  },
  { id: "1499916078039-922301b0eb9b", alt: "Room with a reading chair and plants" },
  { id: "1622429420441-60dd67f737a6", alt: "Bedroom with fairy lights and a soft throw" },
  {
    id: "1787784543209-99d811035313",
    alt: "Bedroom with a teal quilt, an armchair, and a wooden desk",
  },
];

/** General apartment interiors. Kept in the host photo library; seed data no longer uses them. */
export const GENERAL_LISTING_IMAGES: PlaceholderImage[] = [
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

/**
 * Real photos of real student apartments, keyed by listing slug. They lead
 * that listing's gallery; stock photos fill the rest.
 */
export const HOST_LISTING_PHOTOS: Record<string, PlaceholderImage[]> = {
  // Abigail Hsu's apartment in Westwood.
  "sunny-3-bed-kelton-ave-westwood": [
    {
      id: "/photos/abigail-hsu-dining-room.jpg",
      alt: "Dining area with a wood table, gray chairs, and a tall bookshelf",
    },
    {
      id: "/photos/abigail-hsu-living-room.jpg",
      alt: "Living room with a gray sectional, a round rug, and a sliding door to the patio",
    },
  ],
  // Jason's apartment in Westwood.
  "2-bed-landfair-ave-westwood-balcony": [
    {
      id: "/photos/jason-living-room.jpg",
      alt: "Living room on a rainy day, with an arched window over a sliding door to the balcony and a lit rattan lamp",
    },
  ],
};

/** Every listing photo, student set first. The host photo picker shows these in order. */
export const LISTING_IMAGES: PlaceholderImage[] = [
  ...STUDENT_LISTING_IMAGES,
  ...GENERAL_LISTING_IMAGES,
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

/** Marketing imagery: campus, move-in, and students living together. */
export const MARKETING_IMAGES = {
  // The homepage hero keeps the original photo.
  hero: { id: "1512917774080-9991f1c4c750", alt: "Modern house with a garden at golden hour" },
  campus: { id: "1576495199011-eb94736d05d6", alt: "Students walking across a campus lawn" },
  heroAlt: {
    id: "1772724317350-520faccb15e6",
    alt: "Students carrying boxes and luggage outside an apartment building",
  },
  protection: {
    id: "1707903074794-e35472388c44",
    alt: "Student with a backpack opening the door to their building",
  },
  employers: { id: "1497366216548-37526070297c", alt: "Office interior with people at desks" },
  ponds: {
    id: "1543269865-cbf427effbad",
    alt: "Four friends planning around a table with a laptop",
  },
  building: {
    id: "1774078618445-ca7f78a2d830",
    alt: "Brick student apartment building with outdoor stairs",
  },
} satisfies Record<string, PlaceholderImage>;

/** The original, non-student marketing imagery. Kept for reference and reuse. */
export const GENERAL_MARKETING_IMAGES = {
  hero: { id: "1512917774080-9991f1c4c750", alt: "Modern house with a garden at golden hour" },
  heroAlt: { id: "1600585154340-be6161a56a0c", alt: "House exterior with a green lawn" },
  protection: { id: "1600596542815-ffad4c1539a9", alt: "Front door of a house" },
  employers: { id: "1497366216548-37526070297c", alt: "Office interior with people at desks" },
  ponds: { id: "1543807535-eceef0bc6599", alt: "Friends in a shared living room" },
  building: { id: "1515263487990-61b07816b324", alt: "Apartment building facade" },
} satisfies Record<string, PlaceholderImage>;
