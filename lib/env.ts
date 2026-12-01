import { z } from "zod";

/**
 * Typed environment access. Import `env` in server code and `publicEnv`
 * anywhere. Both throw on first access if a required variable is missing, so
 * misconfiguration fails loudly at boot rather than deep in a request.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z
    .string()
    .regex(/^pk_test_/, "Stripe must stay in test mode")
    .optional(),
  NEXT_PUBLIC_MAPBOX_TOKEN: z.string().optional(),
});

const serverSchema = z.object({
  DATABASE_URL: z.string().min(1),
  DATABASE_URL_DIRECT: z.string().optional(),
  SUPABASE_SECRET_KEY: z.string().min(1),
  /** Test-mode (sk_test_) or sandbox (sk_test_ / rk_test_) secret. Live keys are rejected. */
  STRIPE_SECRET_KEY: z.string().regex(/^(sk|rk)_test_/, "Stripe must stay in test mode"),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_").optional(),
  STRIPE_CONNECT_WEBHOOK_SECRET: z.string().startsWith("whsec_").optional(),
  PLATFORM_FEE_BPS: z.coerce.number().int().min(0).max(2000).default(600),
  MOVE_IN_DISPUTE_WINDOW_HOURS: z.coerce.number().int().min(1).default(48),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("Lilypad <hello@lilypad.test>"),
  CRON_SECRET: z.string().min(16).optional(),
});

type PublicEnv = z.infer<typeof publicSchema>;
type ServerEnv = z.infer<typeof serverSchema>;

let cachedPublic: PublicEnv | undefined;
let cachedServer: ServerEnv | undefined;

/** Variables inlined into the client bundle. Read via explicit property access so Next can inline them. */
export function getPublicEnv(): PublicEnv {
  if (cachedPublic) return cachedPublic;
  // The Vercel marketplace integrations for Supabase and Stripe inject their
  // own names (NEXT_PUBLIC_SUPABASE_ANON_KEY, STRIPE_PUBLISHABLE_KEY, ...).
  // Our names take precedence; the integration names are fallbacks.
  cachedPublic = publicSchema.parse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? process.env.STRIPE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_MAPBOX_TOKEN: process.env.NEXT_PUBLIC_MAPBOX_TOKEN,
  });
  return cachedPublic;
}

/** Server-only secrets. Never import from a client component. */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() was called in the browser.");
  }
  if (cachedServer) return cachedServer;
  cachedServer = serverSchema.parse({
    ...process.env,
    DATABASE_URL: process.env.DATABASE_URL ?? process.env.POSTGRES_URL,
    DATABASE_URL_DIRECT: process.env.DATABASE_URL_DIRECT ?? process.env.POSTGRES_URL_NON_POOLING,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
  return cachedServer;
}
