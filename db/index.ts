import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Server-only Drizzle client. Uses the Supabase pooled connection string
 * (transaction mode, port 6543) so it is safe in serverless functions.
 *
 * This client bypasses RLS (it connects as the `postgres` role). Use it for
 * trusted server code (route handlers, server actions, webhooks, cron) and
 * always scope queries by the authenticated user yourself. Client-side and
 * untrusted reads go through Supabase's PostgREST client, which enforces RLS.
 *
 * The connection is created lazily on first use so importing this module
 * (for example during `next build` page-data collection) does not require
 * DATABASE_URL to be set.
 */
export type Db = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { lilypadDb?: Db };

function createDb(): Db {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  }
  const client = postgres(url, { prepare: false, max: 10 });
  return drizzle(client, { schema });
}

export function getDb(): Db {
  if (!globalForDb.lilypadDb) globalForDb.lilypadDb = createDb();
  return globalForDb.lilypadDb;
}

/** Lazy proxy so `db.select()` etc. work without an explicit getDb() call. */
export const db: Db = new Proxy({} as Db, {
  get(_target, prop, receiver) {
    const real = getDb();
    const value = Reflect.get(real, prop, receiver);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { schema };
