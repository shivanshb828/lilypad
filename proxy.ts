import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/** Routes that require a signed-in user. Real authorization happens in RLS and server code. */
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/inbox",
  "/bookings",
  "/ponds",
  "/employer",
  "/admin",
  "/listings/new",
];

export async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  // Demo mode: with no Supabase configured, sessions live in the browser
  // (lib/demo/store) and pages gate themselves. Skip the server redirect.
  const authConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);

  if (
    authConfigured &&
    !user &&
    PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  ) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  return response;
}

export const config = {
  matcher: [
    // Skip static assets and Next internals.
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml)$).*)",
  ],
};
