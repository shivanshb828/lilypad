# Competitor review: SubLeaps (subleaps.com)

Reviewed 2026-11-30 by browsing the live site. Items marked (inferred) come from routes in robots.txt, server-rendered labels, or login-gated UI rather than direct interaction.

Positioning: "The student-verified marketplace for intern housing." Exclusively .edu students. Homepage claims: "$30K+ Rent Saved", "100 Universities", "$0 Fees", "1470+ Students". Built on Next.js, Leaflet + OpenStreetMap for maps, Cloudflare in front.

## 1. User-facing feature inventory

### Accounts and verification

- Email + password sign-up (not OTP). Fields: Full Name, Username (letters, numbers, underscores), Email ("Only .edu emails can create accounts"), Password, Confirm Password, Referral Code (optional).
- Sign-in with email + password, forgot-password email reset flow.
- No OAuth or social login. No terms checkbox on the form.
- Safety page claims profiles show a university badge; no badge was visible on public listing or host blocks.
- Privacy page: edit or delete account info in profile settings; full deletion by contacting support.
- Site-wide sign-up modal for logged-out visitors on homepage and browse.
- Public profile URLs (`/profile/<username>`) exist but redirect to login.

### Listing creation and listing detail

The create form is login-gated. Fields inferred from what the listing detail page and cards render:

- Title (free text; hosts stuff addresses, "NEGOTIABLE", "FEMALE SUBLET" into titles).
- City and state. Street address hidden "until you connect"; only block and city are public.
- Photos (gallery with "1 / 10" counter).
- Original price (struck through) and sublet price per month, with auto-computed "Save 32%" / "-32%" badge.
- Beds, baths.
- Start date and end date.
- Semester tags, multi-select: Fall 2026, Spring 2027, Summer 2027, Fall 2027, Winter 2027, Spring 2028.
- Listing type badge: "Sublease" (only type seen; `/apartments/*/apply` routes suggest an "Apartment" type with an application flow, inferred).
- Gender restriction badge: "Females Only" / "Males Only" / none.
- Amenity tags observed: Furnished, Parking, Pets Allowed, Laundry, Air Conditioning, WiFi, Gym Access, Pool.
- Free-text description.
- Guest capacity (inferred from the "Who" filter).
- Map of listing location.
- Host block: "Hosted by" name, username, initial avatar.
- Buttons: "Message Host", "Book this place" (login-gated), "Report this listing", "Back to listings".
- Not present: room type (private vs shared), house rules, utilities, deposit, lease terms, save or favorite, share, similar listings, verified badge on host, reviews.

### Search and discovery

- `/browse`: card grid, 12 per page, result count, Previous/Next pagination.
- Search bar: Where / When / Who / Search.
  - Where: city, zip, or address with "Use current location" and typeahead (city and county results), plus a search radius selector: 1 / 5 / 10 / 25 (default) / 50 / 100 miles.
  - When: calendar date-range picker.
  - Who: guest capacity min and max steppers.
  - Quick semester chips.
- No sort control, no price slider, no beds or baths filter, no amenity filter, no gender filter, no listing-type filter.
- Card: photo, "Sublease" badge, gender badge, title, strikethrough original price + sublet price + "-N%" badge, beds and baths, city, 3 amenity icons + "+N", date range, semester tags.
- `/map`: full-screen Leaflet map with the same search bar, price pins ("$990"), clustered pins showing count and minimum price ("88 $475+"), "89 listings in view" counter, floating "Post a Listing" button. No side list panel.
- Homepage: "Intern Housing Near You" horizontal carousel of 8 listings.

### City and school pages

- Index `/subleases` ("Find Subleases by Location"): tiles for cities and universities.
- Cities (15): Champaign IL, Urbana IL, Los Angeles CA, Berkeley CA, San Jose CA, San Francisco CA, New York NY, Chicago IL, Ann Arbor MI, Irvine CA, San Diego CA, Seattle WA, Austin TX, Tempe AZ, Boston MA.
- Universities (22): UIUC, UC Berkeley, UCLA, UCSD, UCSB, UC Santa Cruz, UC Irvine, UC Riverside, UC Davis, Stanford, SJSU, Santa Clara, SDSU, CSUSM, USC, NYU, MIT, Duke, Purdue, Rutgers, ASU, UMich.
- Each page: breadcrumb, hero with ".edu" badge and H1, two CTAs ("Find Housing in X", "List Your Place"), stats bar, "Currently N subleases available" + 8 cards or an empty state, SEO copy "Why Sublease in X?", "How It Works", FAQ (3 to 4 questions), "Explore More Locations" cross-links.
- Homepage "Used by Students From" university logo marquee.

### Messaging and social

- In-app messaging: "Message Host", `/inbox` (login required). Safety page: messaging is in-app so there is a record; you can block anyone.
- Roommate groups on every listing: "Find Roommates. Create or join groups to connect with other interested renters" (login-gated).
- "Book this place" button (login-gated; behavior not observable). `/apartments/*/apply` route exists (inferred).
- Report listing link; report profiles and block users per safety page.
- Discord server and Instagram linked in footer; Google Form feedback link.

### Content pages

- `/sublease-guide`: What is Subleasing, Pros, Cons, 6-step checklist, CTA.
- `/safety`: how they keep things safer, red flags and scams, pay safely, meet and tour safely, what to do if something feels wrong.
- `/contact`: mailto plus Google Form, Instagram, Discord icons. No form.
- `/terms` (10 sections) and `/privacy` (6 sections). Terms: no payments or escrow handled; fair-housing clause; termination at discretion.
- No blog, no standalone FAQ, no pricing page.

### Other

- Referral code at sign-up.
- Geolocation "Use current location".
- "Post a Listing" CTAs everywhere (header, browse, map, footer, guide).
- Listing edit route (inferred). `/admin/` route exists (inferred).
- No mobile app, no saved listings, no share button, no notifications UI, no reviews.

## 2. Design notes

- Typography: Geist and Geist Mono. H1 at 60px weight 500. Default Tailwind sizes elsewhere.
- Colors: one brand pink-red (about #E8174A) for buttons, badges, logo, stats, map pins; warm off-white background; near-black text; soft green pill for discount; blue pill for "Males Only", pink pill for "Females Only".
- Layout: 1200px container, rounded-xl cards with thin border and light shadow, Airbnb-style search bar, 4-column card grid, three-icon "How It Works" row, two side-by-side CTA cards, 4-column footer.
- Generic elements: blurred stock hero with centered white text, logo marquee, stats bar, icon trio, default OSM tiles, initial-letter avatars, Google Form feedback, Gmail contact address.
- Listing data quality is low (ALL CAPS titles, prices inside titles, bed/bath mismatches), which suggests loose form validation.

## 3. Features added to the Lilypad parity list from this review

1. Semester and term tags as first-class filter chips, separate from exact date ranges.
2. Search radius selector around a typed city, zip, or address, with "use current location".
3. Guest capacity (how many people the place fits) as a listing field and search dimension.
4. Auto-computed discount from original vs sublet price, shown on cards, detail, and map pins.
5. Map price pins and clusters showing count and lowest price, with an "N listings in view" counter.
6. Listing-level roommate groups (this maps onto ponds; a pond can be attached to a listing).
7. Booking request or application flow beyond messaging (Lilypad's booking flow covers this).
8. Address masking until a booking is accepted, as an explicit trust feature.
9. Block user, and report both listings and profiles.
10. Referral code at sign-up (deferred; tracked in the roadmap backlog).
11. Programmatic SEO city and university pages with FAQ, stats, cross-links, and an empty state.
12. University logo strip and stats bar on landing pages (use real numbers only, no fabricated counts).
13. Community channels (Discord, Instagram) in the footer and a contact page with a real form.
14. Listing edit, pause, and delete for hosts.

## 4. Gaps SubLeaps has that Lilypad should exploit

No sort, no price, bed, amenity, or gender filters, no saved listings, no share, no room type, no house rules, no visible host verification badge, no reviews, and a map with no list panel. None of their money, protection, employer, or group-matching flows exist.
