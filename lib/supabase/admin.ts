import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getPublicEnv, getServerEnv } from "@/lib/env";

/**
 * Service-role client. Bypasses RLS. Use only in trusted server code
 * (webhooks, cron, admin actions) and never pass its results to the client
 * without filtering.
 */
export function createSupabaseAdminClient() {
  const pub = getPublicEnv();
  const srv = getServerEnv();
  return createClient(pub.NEXT_PUBLIC_SUPABASE_URL, srv.SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
