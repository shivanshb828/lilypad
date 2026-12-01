# Lilypad

Verified housing marketplace for interns and students. Interns find safe, verified summer housing; students sublet their place while they are away. The competitor is SubLeaps (free .edu listing board). We win by being the transaction layer: payment protection, employer partnerships, and group ("pond") matching for multi-bedroom units.

Read `docs/PRD.md` for scope, `docs/payments.md` and `docs/matching.md` for the two hard subsystems, and `docs/ROADMAP.md` for who builds what. Agent definitions live in `.claude/agents/`.

## Demo mode (current MVP)

The deployed MVP runs with no database, auth, Stripe, or Mapbox token. Rules:

- Reads come from `db/seed/data` through the pure accessors in `lib/demo/data.ts` (`allListings`, `searchListings`, `getListing`, `allPonds`, `getPond`, `getUser`, `getCompany`).
- The user's own changes (sign-in, saved listings, bookings, created listings, pond membership, messages, preferences, invites) live in `lib/demo/store.ts` (`useDemoStore()`, `demo.*` actions, localStorage only). Do not add new top-level fields to the store without checking with the orchestrator; prefer the existing fields.
- Pages that need a user wrap their content in `<RequireSession roles={[...]} next="/path">` from `components/demo/require-session.tsx`. Sign-in is at `/login` and sets a `DemoSession` for any role.
- Maps use `react-map-gl/maplibre` with the keyless OpenFreeMap style `https://tiles.openfreemap.org/styles/positron`. No Mapbox token needed.
- Fee math still goes through `lib/payments/fees.ts`; matching through `lib/matching`. Keep the "payment protection" wording; never "escrow".
- Every page still has to meet the design rules and the definition of done below (unit tests for logic, a Playwright test per flow, reduced motion, keyboard, no emojis). "Demo" means no backend, not lower quality.
- When the backend lands, swap `useDemoStore` for server data and `demo.*` for server actions; keep the components.

## Commands

```bash
pnpm dev              # next dev (Turbopack) on http://localhost:3000
pnpm build            # production build
pnpm lint             # eslint .
pnpm typecheck        # tsc --noEmit
pnpm test             # vitest run (unit)
pnpm test:e2e         # playwright (starts the dev server itself)
pnpm check            # lint + typecheck + test (the pre-landing gate)
pnpm db:generate      # drizzle-kit generate (after editing db/schema)
pnpm db:migrate       # apply migrations to DATABASE_URL_DIRECT
pnpm db:seed          # tsx db/seed/index.ts
pnpm db:studio        # drizzle studio
```

pnpm is at `~/.hermes/node/bin/pnpm` on the original machine if it is not on PATH. Node 22+.

## Definition of done (every feature, every agent)

A feature is done only when all of these are true:

1. `pnpm lint`, `pnpm typecheck`, and `pnpm test` pass with no warnings.
2. New logic has unit tests (Vitest) and any new user flow has at least one Playwright test in `tests/e2e/`.
3. Every new DB table has RLS policies in a migration, and the migration is checked in.
4. Every animated element has a reduced-motion fallback and was checked with `prefers-reduced-motion: reduce`.
5. No design-rule violations (see below). No emojis, no decorative icons, no generic copy.
6. Interactive elements are keyboard reachable and have visible focus; text meets WCAG AA.
7. `docs/` is updated if behavior described there changed.

Do not mark work done with failing checks "to be fixed later".

## Stack

Next.js 16 (App Router, Cache Components on, Turbopack), React 19.3, TypeScript strict, pnpm, Tailwind CSS v4 (tokens as CSS variables in `app/globals.css`), Supabase (Postgres, Auth with email OTP, Storage, Realtime), Drizzle ORM, Stripe Connect (Express, separate charges and transfers, test mode only), Mapbox GL via react-map-gl, `motion` (Framer Motion successor), native View Transitions through React's `<ViewTransition>`, Lenis, Zod 4, React Hook Form, Radix primitives via the `radix-ui` package, Lucide icons, Vitest, Playwright, Resend + React Email. Deploy target: Vercel.

Next.js 16 differs from older training data. Before writing App Router code, read the relevant page in `node_modules/next/dist/docs/01-app/` (caching, view-transitions, proxy, fetching-data). Key differences:

- `middleware.ts` is now `proxy.ts` (exports `proxy`). Ours refreshes the Supabase session and redirects unauthenticated users off protected routes.
- `cacheComponents: true`. Anything that reads cookies, headers, `searchParams`, or uncached DB data must be inside `<Suspense>`. Cache static data with `"use cache"` + `cacheLife(...)`. Do not reach for `export const dynamic`.
- `params` and `searchParams` are Promises; `await` them.
- `typedRoutes` is on. `Link href` must be a known route or cast.

## Folder structure

```
app/                    routes (App Router). Route groups: (marketing), (auth), (app), (employer), (admin)
  dev/motion/           motion primitives demo page (keep working; qa-reviewer uses it)
components/
  motion/               ClipReveal, LineReveal, ImageReveal, PageTransition, HeroReveal, SmoothScroll
  ui/                   Button, Input, Select, DateRangePicker, Card, Modal, Sheet, Tabs, Toast, ...
  site/                 Header, Footer, and other chrome
  listings/             ListingCard and listing-specific pieces
lib/
  env.ts                typed env (getPublicEnv / getServerEnv)
  supabase/             client.ts (browser), server.ts (RSC/actions), admin.ts (service role), proxy.ts
  payments/             Stripe client, fee math, state machine, webhook handlers
  matching/             pond scoring and group formation (pure, deterministic, heavily tested)
  motion/               shared easing and duration constants
  images.ts             every placeholder photo; swap here later
  format.ts, utils.ts   formatting and cn()
db/
  schema/               Drizzle schema, one file per domain, exported from index.ts
  migrations/           generated SQL + hand-written RLS (0001) and storage (0002)
  seed/                 deterministic seed data (pnpm db:seed)
  index.ts              server-only Drizzle client (bypasses RLS; scope queries yourself)
emails/                 React Email templates
tests/unit, tests/e2e   Vitest and Playwright
docs/                   PRD, payments, matching, roadmap, competitor notes
```

## Conventions

**Naming.** Files are kebab-case (`listing-card.tsx`). Components are PascalCase, hooks `useX`, server actions end in `Action` (`createListingAction`). DB columns snake_case, TS fields camelCase, money is always integer cents with a `Cents` suffix. Dates stored as `date` columns are ISO strings (`YYYY-MM-DD`) in TS.

**Server vs client.** Default to Server Components. Add `"use client"` only for interactivity, hooks, `motion`, or browser APIs. Keep client components small and leaf-level; pass data down as props. Never import `db/`, `lib/supabase/admin`, `lib/payments/stripe`, or `getServerEnv` from a client component (they are `server-only`).

**Data access.** Reads for the signed-in user go through Supabase (RLS) or Drizzle with an explicit `where userId = currentUser.id`. Public catalog reads (listings, cities) use Drizzle and `"use cache"`. All writes go through Server Actions in `app/**/actions.ts` or Route Handlers, validated with Zod before touching the DB. Money state (`bookings`, `payment_intents`, `payouts`, `stipends`) changes only in `lib/payments/` from webhook handlers, cron, or admin actions, never from a client-submitted status.

**Where business logic lives.** Pure logic (fee math, scoring, state transitions, date overlap) lives in `lib/**` as plain functions with unit tests. Server actions orchestrate: validate, authorize, call lib, write, revalidate. Components render. If a function is hard to unit test, it is in the wrong place.

**Validation.** One Zod schema per form or action in a `*.schema.ts` next to its usage, shared between React Hook Form (`zodResolver`) and the server action. Never trust client-provided ids for ownership; re-check in the action.

**Error handling.** Server actions return `{ ok: true, data } | { ok: false, error: string, fieldErrors? }` and never throw to the client. Route handlers return proper status codes with `{ error }` JSON. Log server errors with context (`console.error("[payments] ...", { bookingId })`). Use `error.tsx` and `not-found.tsx` per route group. Stripe webhook handlers must be idempotent: insert into `webhook_events` first, skip on conflict.

**Auth.** Email OTP through Supabase Auth. `.edu` emails are verified students; interns verify through an employer invite code or an uploaded offer letter (admin reviewed). Role and verification flags on `users` are server-managed (a trigger blocks client edits).

**Realtime.** Messaging subscribes to `postgres_changes` on `messages` filtered by `conversation_id`; RLS limits delivery to participants.

**Images.** Use `next/image` with `sizes`. All placeholder photos come from `lib/images.ts`.

**Tests.** Unit tests next to the code or in `tests/unit`, named `*.test.ts(x)`. Playwright specs in `tests/e2e`, one file per flow. The Playwright config has a `chromium-reduced-motion` project; animated pages must pass under it.

**Commits.** Conventional-ish: `feat(payments): ...`, `fix(ui): ...`. Pre-commit runs lint-staged and typecheck.

## Design rules (condensed; the full brief is in docs/PRD.md section 9)

Editorial, high-end real estate. Big confident serif headlines (Fraunces), clean grotesk for UI (Inter Tight), generous whitespace, thin borders, deliberate grid.

**Palette** (tokens in `app/globals.css`, use the utilities, never raw hex):
`pond-ink` #14241B text, `pad-deep` #1F4D3A primary and buttons, `pad` #3E7B5A links and active states, `pad-mist` #DCEBDD soft green surfaces and selected filters, `lotus` #E59AAE accent (hover pins, small details, sparingly), `lotus-deep` #B9506F accent text and focus details, `petal` #F9E9ED rare soft pink surface, `water` #FBFAF6 page background, `white` cards, `moss-50..900` green-tinted neutrals.

Contrast (verified): `pond-ink`, `pad-deep`, `pad`, `moss-600`, and `lotus-deep` all pass AA on `white` and `water`. `lotus-deep` on `petal` is 4.0:1, so only use it there at 24px+ or 19px bold. Placeholder text uses `moss-500`, not `moss-400`.

**Type scale:** `text-display-2xl/xl/lg/md/sm` (fluid, serif) and `text-lead`, `text-caption`, `.eyebrow`. Body is 16px Inter Tight.

**Motion:** primitives in `components/motion/`. `ClipReveal` (clip-path inset reveal on viewport entry), `LineReveal` (masked line-by-line headline), `ImageReveal` (clip reveal + subtle scale for photos), `HeroReveal` (scroll-tied clip-path on a full-bleed image), `PageTransition` (View Transitions wipe in `pad-deep`, shared-element `listing-hero`). Ease `cubic-bezier(0.77, 0, 0.175, 1)`, 0.9 to 1.2s for reveals. Animate only `transform`, `opacity`, `clip-path`. Never animate layout properties; reserve space so nothing shifts. Every primitive falls back to an instant reveal or a simple opacity fade under `prefers-reduced-motion` (`useReducedMotion()` from `motion/react`). Lenis is mounted once in the root layout and disabled under reduced motion.

**Never:** emojis anywhere; grids of icon cards with blurbs; decorative icons (icons only for real function: close, search, map pin, chevron; Lucide at stroke 1.5); purple or blue gradients, glassmorphism, glowing blobs, sparkles; generic marketing copy ("Revolutionize your housing experience"); pill badges everywhere; drop shadows on every card. Prefer thin `border-border` lines, sharp hierarchy, and real photography. Write specific, plain copy: "Your summer place, verified and protected."

**Copy voice:** plain, specific, second person, present tense. Name the thing (deposit, 48 hours, 6% fee). No exclamation marks in UI.

## Working in parallel

Each agent in `.claude/agents/` owns specific folders. Do not edit files outside your ownership; if you need a change there, write a note in `.context/requests/<agent>.md` and stub around it. Shared files (`db/schema/*`, `app/globals.css`, `components/ui/*`) are owned by `marketplace-core` (schema), `frontend-motion` (css, ui); other agents propose changes via `.context/requests`. Run `pnpm check` before every commit.
