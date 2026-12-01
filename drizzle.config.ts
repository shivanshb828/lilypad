import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./db/schema/index.ts",
  out: "./db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    // Use the direct (non-pooled, port 5432) Supabase connection for migrations.
    url:
      process.env.DATABASE_URL_DIRECT ??
      process.env.POSTGRES_URL_NON_POOLING ??
      process.env.DATABASE_URL ??
      process.env.POSTGRES_URL ??
      "",
  },
  schemaFilter: ["public"],
  verbose: true,
  strict: true,
});
