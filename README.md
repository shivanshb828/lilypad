# Lilypad

Verified housing marketplace for interns and students. Interns find safe, verified summer housing near their internship; students sublet their place while they are away. Unlike a listing board, Lilypad is the transaction layer: payment protection, employer partnerships, and group ("pond") matching for multi-bedroom units.

Read `CLAUDE.md` for conventions and `docs/` for the product spec, payments design, matching design, and roadmap.

**Live demo:** https://lilypad-swart.vercel.app (Vercel project `lilypad`, deploys from GitHub `shivanshb828/lilypad`).

## Demo mode

The current build is a dummy MVP: no database, auth, Stripe, or map token. Reads come from `db/seed/data`; everything you do (sign in, save, book, list, join a pond, message) is kept in your browser's localStorage under the key `lilypad-demo-v1`. See the "Demo mode" section in `CLAUDE.md`. The setup steps below are for turning on the real backend and are not needed to run or deploy the demo.

## Stack

Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS v4, Supabase (Postgres, Auth, Storage, Realtime), Drizzle ORM, Stripe Connect (test mode), Mapbox GL, `motion`, Lenis, Zod, React Hook Form, Vitest, Playwright, pnpm. Deployed on Vercel.

## Prerequisites

- Node 22 or newer
- pnpm 10 or newer (`corepack enable` or `npm i -g pnpm`)
- A Supabase project (free tier is fine)
- A Stripe account in test mode, plus the Stripe CLI for local webhooks
- A Mapbox account for a public token
- Optional for email: a Resend account

## Setup

1. Install dependencies.

   ```bash
   pnpm install
   ```

2. Create `.env.local` from the example and fill it in. Every variable is documented inline.

   ```bash
   cp .env.example .env.local
   ```

3. Supabase. Create a project at supabase.com, then:
   - Project Settings > API: copy the URL, the publishable key, and the secret key into `.env.local`.
   - Project Settings > Database: copy the pooled (port 6543) and direct (port 5432) connection strings into `DATABASE_URL` and `DATABASE_URL_DIRECT`.
   - Authentication > Providers > Email: enable Email, turn on "Confirm email", and set the OTP template so sign-in uses a 6-digit code (the `{{ .Token }}` variable). Set Site URL to `http://localhost:3000`.
   - Apply migrations (creates tables, RLS policies, triggers, and storage buckets):

     ```bash
     pnpm db:migrate
     ```

   - Seed data (creates auth users with the password in `SEED_PASSWORD`, default `lilypad-dev-2026`, plus 40 listings, 3 employers, ponds):

     ```bash
     pnpm db:seed
     ```

4. Stripe. In test mode:
   - Developers > API keys: copy the secret and publishable keys.
   - Enable Connect (Settings > Connect) with Express accounts.
   - Run the CLI to forward webhooks locally and copy the signing secret into `STRIPE_WEBHOOK_SECRET`:

     ```bash
     stripe listen --forward-to localhost:3000/api/webhooks/stripe
     ```

   - For Connect events, run a second listener with `--forward-connect-to` or create a dashboard endpoint and put its secret in `STRIPE_CONNECT_WEBHOOK_SECRET`.

5. Mapbox. Create a public token with `styles:read` and `fonts:read` scopes and put it in `NEXT_PUBLIC_MAPBOX_TOKEN`.

6. Run the app.

   ```bash
   pnpm dev
   ```

   Open http://localhost:3000. The homepage and `/dev/motion` work without any environment variables; auth, data, payments, and maps need the keys above.

## Commands

| Command                          | What it does                                        |
| -------------------------------- | --------------------------------------------------- |
| `pnpm dev`                       | Dev server with Turbopack                           |
| `pnpm build` / `pnpm start`      | Production build and serve                          |
| `pnpm lint` / `pnpm typecheck`   | ESLint and `tsc --noEmit`                           |
| `pnpm test`                      | Unit tests (Vitest)                                 |
| `pnpm test:e2e`                  | Playwright end-to-end tests (starts the dev server) |
| `pnpm check`                     | lint + typecheck + unit tests                       |
| `pnpm db:generate`               | Generate a migration after editing `db/schema`      |
| `pnpm db:migrate`                | Apply migrations                                    |
| `pnpm db:seed` / `pnpm db:reset` | Seed, or wipe and reseed                            |
| `pnpm db:studio`                 | Drizzle Studio                                      |

Playwright needs browsers once: `pnpm exec playwright install chromium`.

## Project layout

```
app/              routes (App Router)
components/       motion/, ui/, site/, listings/, marketing/
lib/              env, supabase clients, payments/, matching/, format, images
db/               schema/, migrations/, seed/
emails/           React Email templates
tests/            unit/ and e2e/
docs/             PRD, payments, matching, roadmap, competitor notes
.claude/agents/   subagent definitions for parallel work
```

## Deploying to Vercel

1. Import the repo in Vercel. Framework preset: Next.js. Build command `pnpm build`.
2. Add every variable from `.env.example` as an environment variable (production and preview). Use test-mode Stripe keys until legal review is complete.
3. Point the Stripe webhook endpoint at `https://<your-domain>/api/webhooks/stripe`.
4. Set the Supabase Site URL and redirect URLs to your Vercel domain.
5. Add a Vercel Cron for `/api/cron/release-held-funds` (hourly) and `/api/cron/collect-rent` (daily) once the payments workstream ships them; they authenticate with `CRON_SECRET`.

## Working with agents

`.claude/agents/` defines six subagents (frontend-motion, payments, matching, employer, marketplace-core, qa-reviewer) with explicit folder ownership. `docs/ROADMAP.md` maps the build into parallel workstreams with dependencies and includes the first prompt for each agent. Run each in its own git worktree:

```bash
git worktree add ../lilypad-payments -b feat/payments
```

## Legal note

Holding funds between tenant and host has money-transmission implications. The product copy says "payment protection" and never "escrow". No real money moves until legal review is complete; Stripe stays in test mode.
