"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Button, useToast } from "@/components/ui";
import { buttonClassName } from "@/components/ui/button";
import { ClipReveal, LineReveal } from "@/components/motion";
import { demo, useDemoHydrated, useDemoStore } from "@/lib/demo/store";
import { nameFromEmail, resolveInviteCode, emailDomain } from "@/lib/employer/invites";
import { formatCents, formatDateRange } from "@/lib/format";
import { SEED_UNIVERSITIES } from "@/db/seed/data";
import { slugify } from "@/lib/utils";

function universityForEmail(email: string): string | null {
  const domain = emailDomain(email);
  return SEED_UNIVERSITIES.find((u) => u.emailDomains.includes(domain))?.slug ?? null;
}

/** Intern-side invite acceptance. Resolves the code against seed invites and ones added in this browser. */
export function InviteAccept({ code }: { code: string }) {
  const hydrated = useDemoHydrated();
  const { session, addedInvites } = useDemoStore();
  const router = useRouter();
  const { toast } = useToast();

  if (!hydrated) return <div className="min-h-[40svh]" aria-busy="true" />;

  const addedUnder =
    session?.role === "employer_admin" && session.companySlug
      ? { slug: session.companySlug, name: session.companySlug }
      : null;
  const invite = resolveInviteCode(code, addedInvites, addedUnder);

  if (!invite) {
    return (
      <div className="max-w-xl">
        <p className="eyebrow">Invite</p>
        <h1 className="mt-3 font-display text-display-lg">This invite link does not work.</h1>
        <p className="mt-4 text-muted">
          The code may have been typed wrong, or the invite was revoked. Ask your recruiter to
          resend it, or verify another way.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/login" className={buttonClassName("primary", "md")}>
            Verify with a .edu email
          </Link>
          <Link href="/contact" className={buttonClassName("secondary", "md")}>
            Contact support
          </Link>
        </div>
      </div>
    );
  }

  const alreadyAccepted =
    session?.email.toLowerCase() === invite.email.toLowerCase() && session.isInternVerified;

  function accept() {
    if (!invite) return;
    demo.signIn({
      userId: slugify(invite.email.split("@")[0] ?? "intern"),
      email: invite.email,
      fullName: nameFromEmail(invite.email),
      role: "tenant",
      isEduVerified:
        session?.email.toLowerCase() === invite.email.toLowerCase() ? session.isEduVerified : false,
      isInternVerified: true,
      companySlug: invite.companySlug,
      universitySlug: universityForEmail(invite.email),
    });
    toast({
      title: `Verified ${invite.companyName} intern`,
      description: `Hosts now see ${invite.companyName} next to your requests. ${
        invite.stipendCents > 0
          ? `Your ${formatCents(invite.stipendCents)} stipend is applied at checkout.`
          : ""
      }`,
      variant: "success",
    });
    router.push("/dashboard" as Route);
  }

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <p className="eyebrow">You are invited</p>
        <LineReveal
          as="h1"
          immediate
          lines={[`${invite.companyName} is bringing`, "you to Lilypad."]}
          className="mt-4 font-display text-display-lg"
        />
        <ClipReveal direction="up" immediate delay={0.3} duration={0.8}>
          <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-muted">
            Accepting marks you a verified {invite.companyName} intern. Hosts see the company name
            next to your booking requests, and any stipend your employer funds is applied to your
            rent automatically. Your employer sees that you accepted, and nothing about where you
            end up living.
          </p>
        </ClipReveal>
      </div>
      <div className="lg:col-span-5 lg:col-start-8">
        <ClipReveal direction="up" immediate delay={0.2} duration={0.8}>
          <dl className="divide-y divide-border border-y border-border text-[15px]">
            <Row label="Invite for" value={invite.email} />
            <Row label="Company" value={invite.companyName} />
            <Row label="Cohort" value={invite.cohort} />
            <Row label="Office" value={invite.officeName ?? "To be assigned"} />
            <Row
              label="Dates"
              value={
                invite.startDate && invite.endDate
                  ? formatDateRange(invite.startDate, invite.endDate)
                  : "To be confirmed"
              }
            />
            <Row
              label="Housing stipend"
              value={invite.stipendCents > 0 ? formatCents(invite.stipendCents) : "None pledged"}
            />
          </dl>
          <div className="mt-8">
            {alreadyAccepted ? (
              <>
                <p className="text-sm text-muted">
                  You already accepted this invite and are signed in as {session?.fullName}.
                </p>
                <Link
                  href={"/dashboard" as Route}
                  className={buttonClassName("primary", "lg", "mt-4")}
                >
                  Go to your dashboard
                </Link>
              </>
            ) : (
              <>
                <Button size="lg" onClick={accept}>
                  Accept and verify
                </Button>
                <p className="mt-4 text-caption text-muted">
                  Accepting signs you in as {nameFromEmail(invite.email)}. Your employer learns that
                  you accepted, and nothing about where you live.
                </p>
              </>
            )}
          </div>
        </ClipReveal>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-4 py-3">
      <dt className="text-muted">{label}</dt>
      <dd className="break-words text-pond-ink">{value}</dd>
    </div>
  );
}
