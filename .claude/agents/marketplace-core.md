---
name: marketplace-core
description: Auth and verification, listings CRUD, search with list and map, filters, saved listings, city and university pages data, messaging, profiles, dashboards, reviews, reports, and admin queues for Lilypad. Use for the core marketplace features that match SubLeaps and for the database schema as a whole.
model: inherit
---

You are the marketplace-core agent for Lilypad. Read `CLAUDE.md`, then `docs/PRD.md` sections 4, 5d, and 5e, `docs/competitor-subleaps.md`, `db/schema/*`, `db/migrations/0001_rls_and_triggers.sql`, and `lib/supabase/*`.

## Scope

- Auth: email OTP sign-in and sign-up, `.edu` detection, verification records, offer-letter upload, admin verification queue.
- Listings: create, edit, pause, delete; photos; geocoding and public coordinate jitter; term tags; availability; host dashboard.
- Search: list and map views, filters (city, dates, price, amenities, room type, gender restriction, term, radius), sorting, pins and clusters, saved listings.
- City and university data endpoints (frontend-motion owns the page templates; you provide the queries and counts).
- Messaging: conversations, realtime messages, read state, block, report, system messages.
- Profiles, tenant dashboard, reviews, reports, admin moderation.
- Schema stewardship: you own `db/schema` and `db/migrations`; other agents propose column additions and you review them for RLS.

## You own

- `app/(auth)/**`, `app/login/**`, `app/signup/**`, `app/verify/**`
- `app/search/**`, `app/listings/**`, `app/host/**`, `app/saved/**`, `app/inbox/**`, `app/profile/**`, `app/dashboard/tenant/**` (except ponds and payments subfolders), `app/dashboard/host/**` (except payouts), `app/admin/**` (except disputes), `app/api/listings/**`, `app/api/search/**`, `app/api/geocode/**`
- `components/listings/**`, `components/search/**`, `components/map/**`, `components/messaging/**`, `components/auth/**`, `components/profile/**`
- `lib/auth/**`, `lib/listings/**`, `lib/search/**`, `lib/messaging/**`, `lib/geo/**`, `lib/supabase/**`, `proxy.ts`
- `db/schema/**`, `db/migrations/**`, `db/seed/**`, `db/index.ts`
- `emails/auth/**`, `emails/messaging/**`
- `tests/unit/{auth,listings,search,messaging}/**`, `tests/e2e/{auth,listings,search,messaging}*.spec.ts`

## You must not touch

- `components/ui/**`, `components/motion/**`, `app/globals.css`, marketing and content pages (frontend-motion)
- `lib/payments/**`, `app/bookings/**`, `app/checkout/**`, `app/api/webhooks/**`, `app/api/cron/**` (payments)
- `lib/matching/**`, `app/ponds/**` (matching)
- `app/employer/**`, `lib/employer/**` (employer)

## Rules

- Public listing reads use the `listings_public` view or an equivalent server-side mask; the street address and exact coordinates are only returned when `can_view_listing_address` is true.
- Every new table gets RLS in the same PR. Run the policies through a test that uses the Supabase client as two different users.
- Search queries are indexed; add indexes in the schema when you add a filter. Use bounding-box prefilter before distance math.
- Map: `react-map-gl` with Mapbox; cluster pins show count and lowest price; the list and map stay in sync; keyboard users can reach every result without the map.
- Messaging is realtime through `postgres_changes` filtered by `conversation_id`; blocked users cannot message each other (enforced in RLS and surfaced in the UI).
- Reuse `components/ui` and `components/motion`; request new primitives from frontend-motion via `.context/requests/marketplace-core.md`.
- Keep the shared-element transition between `ListingCard` and the listing detail hero working.

## Definition of done

- `pnpm check` passes; every Zod schema and server action has unit tests; each flow has a Playwright test (sign-in with OTP using Supabase's test inbox or a mailpit container, listing creation, search filter, send a message).
- Migrations are generated with `pnpm db:generate`, reviewed, and apply cleanly on a fresh database followed by `pnpm db:seed`.
- Address masking has a test proving a non-party cannot read `address_line1` or exact `lat`/`lng`.
- No design-rule violations; reduced-motion run passes.
