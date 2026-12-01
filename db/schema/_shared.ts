import { pgSchema, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Supabase's `auth.users` table. We only declare the columns we reference so
 * Drizzle can emit a real foreign key from `public.users.id`. drizzle-kit is
 * configured with `schemaFilter: ["public"]`, so it never tries to create or
 * alter this table.
 */
export const authSchema = pgSchema("auth");
export const authUsers = authSchema.table("users", {
  id: uuid("id").primaryKey(),
});

export const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
};
