import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase session cookie on every request. Called from
 * proxy.ts. Returns the response to continue with, plus the user (or null)
 * so the proxy can do optimistic redirects.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    // Env not configured yet (fresh clone). Let the request through so the
    // marketing site and /dev pages still work.
    return { response, user: null };
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet)
          response.cookies.set(name, value, options);
      },
    },
  });

  // getClaims() validates the JWT locally; cheaper than getUser() on every request.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims
    ? { id: data.claims.sub, email: data.claims.email as string | undefined }
    : null;

  return { response, user };
}
