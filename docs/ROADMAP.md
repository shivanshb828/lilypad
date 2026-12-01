# Roadmap: parallel workstreams

This splits the build into six workstreams, one per agent in `.claude/agents/`. Each runs in its own git worktree and branch. Dependencies are explicit so agents can start in the right order and stub what they are waiting on.

Status legend: done (this scaffold), ready (can start now), blocked (waiting on a listed dependency).

## What exists today (phase 0, done)

- Next.js 16 app, strict TypeScript, Tailwind v4 tokens, fonts, Lenis, View Transitions.
- Drizzle schema for all 32 tables, migrations 0000 (tables), 0001 (RLS, triggers, views), 0002 (storage buckets).
- Supabase clients (browser, server, admin, proxy) and `proxy.ts` session refresh with protected-route redirects.
- Motion primitives (`ClipReveal`, `LineReveal`, `ImageReveal`, `HeroReveal`, `PageTransition`, `SharedElement`, `SmoothScroll`) with reduced-motion fallbacks and `/dev/motion`.
- UI components (Button, Input, Textarea, Field, Select, DateRangePicker, Card, Modal, Sheet, Tabs, Toast, Tag) and `/dev/ui`.
- Marketing homepage from seed data; placeholder routes for every nav link; seed-backed listing detail stub.
- Pure libraries with tests: `lib/payments` (fees, state machine, rent schedule, webhook skeleton) and `lib/matching` (constraints, scoring, group formation, lifecycle).
- Seed data (40 listings, 3 employers, users per role, ponds) and `pnpm db:seed`.
- Docs: PRD, payments, matching, competitor review. Agent definitions.

## Dependency graph

```
schema + RLS (done)
  ├─ auth + verification ──────────────┐ marketplace-core
  ├─ listings CRUD + photos ───────────┤
  │     ├─ search + map + filters      │
  │     ├─ city + university pages     │
  │     └─ messaging (realtime)        │
  │
  ├─ Stripe Connect onboarding ────────┐ payments (needs auth)
  │     └─ booking + checkout ─────────┤ (needs listings + auth)
  │           ├─ hold / release / cron │
  │           ├─ recurring rent        │
  │           ├─ refunds + disputes    │
  │           └─ receipts + ledger UI  │
  │
  ├─ employer onboarding + invites ────┐ employer (needs auth)
  │     ├─ intern badge                │ (needs verification)
  │     ├─ stipend funding ────────────┤ (needs payments: stipend_funding intents)
  │     └─ aggregate dashboard         │ (needs bookings for status counts)
  │
  ├─ preferences + suggestions UI ─────┐ matching (needs auth)
  │     ├─ pond create / apply / lock  │
  │     ├─ pond chat ──────────────────┤ (needs messaging)
  │     └─ group booking + shares ─────┘ (needs booking + checkout)
  │
  └─ pages, polish, design fidelity ───── frontend-motion (continuous; owns ui/motion/css)

qa-reviewer reviews every PR against CLAUDE.md and docs/PRD.md.
```

## Phases

### Phase 1 (start now, all in parallel)

| Workstream                    | Agent            | Scope                                                                                                                                                                    | Depends on                     |
| ----------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| Auth and verification         | marketplace-core | Email OTP sign-in and sign-up pages, `.edu` detection, verification records, offer-letter upload to `verification-docs`, admin review queue stub, profile page           | schema (done)                  |
| Listings CRUD                 | marketplace-core | Create/edit/pause/delete listing with every PRD field, photo upload to `listing-photos`, address geocoding (Mapbox), term tags, slug generation, host dashboard list     | auth                           |
| Payments library and Connect  | payments         | Fill in webhook handlers, Stripe Connect Express onboarding (account link, return/refresh routes, `account.updated`), host payout settings UI, `stipend_funding` intents | schema (done), auth for the UI |
| Employer onboarding           | employer         | Employer sign-up, company + office records, invite creation (single and CSV), invite acceptance flow setting `is_intern_verified`, "Verified intern" badge component     | auth                           |
| Matching preferences          | matching         | Preferences form, suggestions page using `lib/matching`, pond create/apply/invite/accept/lock, pond page                                                                 | auth                           |
| Marketing and design fidelity | frontend-motion  | City and university page templates, sublease guide, safety/privacy/terms/contact, dashboards shell, empty states, motion polish, Lighthouse and a11y pass                | nothing                        |

### Phase 2 (after phase 1 lands)

| Workstream           | Agent            | Scope                                                                                                                                                                   | Depends on              |
| -------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| Search, map, filters | marketplace-core | `/search` list + map (react-map-gl), filters, sorting, clusters with count and lowest price, "N in view", saved listings                                                | listings                |
| Messaging            | marketplace-core | Conversations, realtime messages, block, report, system messages                                                                                                        | auth, listings          |
| Booking and checkout | payments         | Request to book, host accept, checkout with Stripe Elements (deposit + first month + fee, stipend applied), hold, move-in confirmation, 48h auto-release cron, receipts | listings, auth, Connect |
| Stipends             | employer         | Fund stipend via `stipend_funding` intent, allocation at checkout, remaining balance, employer dashboard counts                                                         | payments checkout       |
| Group booking        | matching         | Pond picks a listing, group booking request, `booking_shares`, per-member checkout, drop-out handling                                                                   | checkout, messaging     |

### Phase 3

| Workstream                        | Agent                       | Scope                                                                                                       | Depends on       |
| --------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------- |
| Recurring rent, refunds, disputes | payments                    | Monthly collection cron, retry and grace, partial refunds, dispute open/review/resolve, admin dispute queue | checkout         |
| Reviews and trust                 | marketplace-core            | Reviews after completed booking, host verification badge, report queue                                      | bookings         |
| Employer reporting                | employer                    | Aggregate export, cohort view                                                                               | stipends         |
| Admin                             | marketplace-core + payments | Verification queue, listing moderation, dispute queue, reports                                              | everything above |
| E2E coverage and release          | qa-reviewer                 | Full Playwright flows per role, reduced-motion runs, a11y audit, production checklist                       | everything above |

## Backlog (not scheduled)

Referral codes, notifications center and email digests, calendar sync for availability, lease document generation, identity verification (Stripe Identity), international cities, mobile app, university logo strip with real partners, SEO content expansion beyond 7 cities.

## Branching and worktrees

One worktree per agent:

```bash
git worktree add ../lilypad-marketplace-core -b feat/marketplace-core
git worktree add ../lilypad-payments -b feat/payments
git worktree add ../lilypad-matching -b feat/matching
git worktree add ../lilypad-employer -b feat/employer
git worktree add ../lilypad-frontend-motion -b feat/frontend-motion
```

Each worktree needs its own `pnpm install` and `.env.local`. Schema changes are the one shared surface: an agent that needs a column adds it in `db/schema`, runs `pnpm db:generate`, and lands that PR first so others can rebase.

## First prompts for each agent

Copy these verbatim into a fresh Claude Code session in the agent's worktree.

**marketplace-core**

> You are the marketplace-core agent (read .claude/agents/marketplace-core.md, CLAUDE.md, docs/PRD.md sections 4 and 5d, docs/ROADMAP.md). Phase 1: build auth and listings. 1) Email OTP sign-in and sign-up at /login and /signup using Supabase Auth with lib/supabase, detecting .edu domains against the universities table and creating an edu_email verification. 2) Offer-letter upload to the verification-docs bucket with an admin review queue at /admin/verifications. 3) Listing create and edit at /host/listings/new and /host/listings/[id]/edit covering every field in db/schema/listings.ts and PRD story PAR-03, with photo upload to listing-photos, Mapbox geocoding for lat/lng and public jitter, term tags, and slug generation; a host dashboard at /dashboard/host listing their listings with pause, delete, and status. 4) Replace the seed-backed /listings/[slug] with a DB-backed page using listings_public (address masked) and keep the shared-element transition. Write unit tests for every Zod schema and server action and Playwright tests for sign-in and listing creation. Run pnpm check before each commit.

**payments**

> You are the payments agent (read .claude/agents/payments.md, CLAUDE.md, docs/payments.md, docs/PRD.md section 5a, lib/payments/*). Phase 1: 1) Implement the stubbed handlers in lib/payments/webhooks.ts against the schema, with idempotency through webhook_events and unit tests using recorded Stripe event fixtures. 2) Stripe Connect Express onboarding for hosts: server actions to create the account, account links at /dashboard/host/payouts with return and refresh routes, account.updated handling that sets stripe_connect_onboarded. 3) A stipend_funding payment flow callable by the employer workstream: createStipendFundingIntent(employerAccountId, amountCents) with a webhook that marks the stipend funded. 4) Add the cron route handlers /api/cron/release-held-funds and /api/cron/collect-rent guarded by CRON_SECRET, implemented against lib/payments/schedule.ts, with tests. Do not build checkout UI yet; marketplace-core is still landing listings. Everything stays in Stripe test mode. Run pnpm check before each commit.

**matching**

> You are the matching agent (read .claude/agents/matching.md, CLAUDE.md, docs/matching.md, docs/PRD.md section 5c, lib/matching/*). Phase 1: 1) Matching preferences form at /ponds/preferences backed by matching_preferences with Zod validation shared between React Hook Form and the server action. 2) Suggestions page at /ponds/suggestions that loads discoverable candidates in the user's city and ranks them with lib/matching, showing an explained score (component breakdown) without exposing other users' raw lifestyle answers. 3) Pond lifecycle: create at /ponds/new, pond page at /ponds/[id] with members, apply, invite, accept, decline, leave, and lead lock, enforcing lib/matching/lifecycle transitions in server actions and RLS. 4) Rank listings for a locked pond using rankListingsForPond. Unit tests for every server action and a Playwright test for create, apply, accept, lock. Group booking and pond chat come in phase 2 once payments and messaging land. Run pnpm check before each commit.

**employer**

> You are the employer agent (read .claude/agents/employer.md, CLAUDE.md, docs/PRD.md section 5b, db/schema/companies.ts). Phase 1: 1) Employer sign-up at /employers/signup creating company, employer_accounts, and the owner employer_members row in one server action using the admin client. 2) Office management under /employer/offices with Mapbox geocoding. 3) Invites at /employer/invites: single email and CSV upload, invite codes, email via emails/ with Resend, revoke, expiry; acceptance flow at /invite/[code] that links the intern, sets is_intern_verified and companyId, and creates an employer_invite verification. 4) A VerifiedInternBadge component in components/employer used on profiles and messages. 5) Employer dashboard shell at /employer showing invite counts by status; placement counts arrive in phase 2 from bookings. Never expose intern addresses, listings, or payments to employer members. Unit tests for actions and RLS expectations, Playwright for invite acceptance. Run pnpm check before each commit.

**frontend-motion**

> You are the frontend-motion agent (read .claude/agents/frontend-motion.md, CLAUDE.md, docs/PRD.md section 9, components/motion/_, components/ui/_, app/dev/*). Phase 1: 1) Build the city page template at /cities/[slug] and university pages at /universities/[slug] from seed data with hero ImageReveal, listing grid, FAQ, cross-links, and an empty state. 2) Replace the placeholder sublease guide, safety, privacy, terms, and contact pages with real editorial layouts and specific copy (no generic marketing). 3) Dashboard shells for tenant, host, and employer under app/(app) with a sidebar and empty states that the other agents fill in. 4) Add components/ui pieces the other workstreams will need: Checkbox, RadioGroup, Switch, Slider (price), Avatar, Skeleton, EmptyState, Stepper, DataTable. 5) Audit the homepage and /dev pages for layout shift, Lighthouse performance over 90, reduced-motion correctness, and keyboard focus; fix what you find. Keep /dev/motion and /dev/ui up to date. Run pnpm check before each commit.

**qa-reviewer**

> You are the qa-reviewer agent (read .claude/agents/qa-reviewer.md, CLAUDE.md, docs/PRD.md). Review the open PRs from the other agents. For each: run pnpm check and pnpm test:e2e, diff against the PRD acceptance criteria for the stories it claims, confirm every new table has RLS in a migration, run the changed pages under the chromium-reduced-motion Playwright project, check keyboard navigation and WCAG AA contrast on new UI, and grep the diff for design-rule violations (emojis, decorative icons, icon-grid feature rows, generic copy, gradients, pill badges, drop shadows on cards, raw hex colors). Post findings as review comments grouped by severity with file and line. Do not fix code yourself unless the author asks.
