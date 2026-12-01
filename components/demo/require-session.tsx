"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useDemoHydrated, useDemoStore, type DemoRole, type DemoSession } from "@/lib/demo/store";
import { buttonClassName } from "@/components/ui/button";

/**
 * Client-side gate for demo pages that need a signed-in user. Renders a
 * sign-in prompt instead of the children when there is no session (or the
 * wrong role). Replace with the server session check when auth lands.
 */
export function RequireSession({
  roles,
  next,
  children,
}: {
  roles?: DemoRole[];
  next: string;
  children: (session: DemoSession) => ReactNode;
}) {
  const hydrated = useDemoHydrated();
  const { session } = useDemoStore();

  if (!hydrated) return <div className="min-h-[40svh]" aria-busy="true" />;

  if (!session || (roles && !roles.includes(session.role))) {
    return (
      <div className="container-site py-24">
        <p className="eyebrow">Sign in needed</p>
        <h1 className="mt-3 font-display text-display-md">
          {session
            ? `This page is for ${roles?.join(" or ").replaceAll("_", " ")} accounts.`
            : "Sign in to continue."}
        </h1>
        <p className="mt-3 max-w-md text-muted">
          This is a demo. Pick any role on the sign-in page and you are in; nothing is sent
          anywhere.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(next)}${roles?.[0] ? `&role=${roles[0]}` : ""}`}
          className={buttonClassName("primary", "md", "mt-6")}
        >
          Sign in
        </Link>
      </div>
    );
  }

  return <>{children(session)}</>;
}
