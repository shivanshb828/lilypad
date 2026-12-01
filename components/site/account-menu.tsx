"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { demo, useDemoHydrated, useDemoStore } from "@/lib/demo/store";
import { buttonClassName } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DASHBOARD: Record<
  string,
  { href: "/dashboard" | "/host/dashboard" | "/employer"; label: string }
> = {
  tenant: { href: "/dashboard", label: "Dashboard" },
  host: { href: "/host/dashboard", label: "Host dashboard" },
  employer_admin: { href: "/employer", label: "Employer dashboard" },
};

/** Sign-in links or the signed-in user's name, dashboard link, and sign out. Demo mode. */
export function AccountMenu({ inverted = false }: { inverted?: boolean }) {
  const { session } = useDemoStore();
  const hydrated = useDemoHydrated();
  const router = useRouter();
  const linkClass = inverted
    ? "text-[15px] text-white/90 hover:underline"
    : "text-[15px] text-pond-ink hover:underline";

  if (!hydrated) return <div className="h-9 w-40" aria-hidden="true" />;

  if (!session) {
    return (
      <>
        <Link href="/login" className={linkClass}>
          Sign in
        </Link>
        <Link
          href="/login"
          className={buttonClassName(
            inverted ? "secondary" : "primary",
            "sm",
            inverted ? "border-white text-white hover:bg-white hover:text-pond-ink" : undefined,
          )}
        >
          Get started
        </Link>
      </>
    );
  }

  const dash = DASHBOARD[session.role] ?? DASHBOARD.tenant!;
  return (
    <>
      <Link href="/inbox" className={linkClass}>
        Inbox
      </Link>
      <Link href={dash.href} className={cn(linkClass, "font-medium")}>
        {session.fullName.split(" ")[0]}
      </Link>
      <button
        type="button"
        onClick={() => {
          demo.signOut();
          router.push("/");
        }}
        className={cn(linkClass, "text-muted")}
      >
        Sign out
      </button>
    </>
  );
}
