"use client";

import { useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";
import { ClipReveal } from "@/components/motion";
import { useDemoStore, type DemoSession } from "@/lib/demo/store";
import { accountFor, invitesFor, type EmployerInvite } from "@/lib/employer/invites";
import { aggregateCounts, placementRows } from "@/lib/employer/aggregate";
import { formatCents, formatDateRange } from "@/lib/format";
import { InvitesTab } from "./invites-tab";
import { OfficesTab } from "./offices-tab";
import { StipendsTab } from "./stipends-tab";
import { ReportTab } from "./report-tab";

/** "acme-labs" -> "Acme Labs", for companies created at sign-up (the session carries only a slug). */
function nameFromSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join(" ");
}

export function EmployerDashboard({ session }: { session: DemoSession }) {
  const { addedInvites } = useDemoStore();
  const [revoked, setRevoked] = useState<Set<string>>(() => new Set());

  const companySlug = session.companySlug ?? "your-company";
  const account = useMemo(() => accountFor(companySlug, nameFromSlug(companySlug)), [companySlug]);

  const invites: EmployerInvite[] = useMemo(
    () =>
      invitesFor(account, addedInvites).map((i) =>
        revoked.has(i.email.toLowerCase()) ? { ...i, status: "revoked", placement: null } : i,
      ),
    [account, addedInvites, revoked],
  );
  const counts = useMemo(() => aggregateCounts(invites), [invites]);
  const rows = placementRows(counts);
  const defaultCohort = invites[0]?.cohort ?? "Summer 2027";

  const stats = [
    { label: "Interns invited", value: String(counts.invited) },
    { label: "Accepted invites", value: String(counts.accepted) },
    { label: "Housed", value: String(counts.housed) },
    { label: "Searching", value: String(counts.searching) },
    { label: "Stipend pledged", value: formatCents(counts.stipendPledgedCents) },
    { label: "Funded", value: formatCents(counts.stipendFundedCents) },
    { label: "Applied", value: formatCents(counts.stipendAppliedCents) },
  ];

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Employer dashboard</p>
          <h1 className="mt-3 font-display text-display-lg">{account.name}</h1>
          <p className="mt-3 text-muted">
            {account.programStartDate && account.programEndDate
              ? `Program ${formatDateRange(account.programStartDate, account.programEndDate)}. `
              : "Program dates not set. "}
            {account.offices.length > 0
              ? `${account.offices.length === 1 ? "Office" : "Offices"}: ${account.offices.map((o) => o.name).join(", ")}.`
              : "No offices yet."}
          </p>
        </div>
        <p className="text-caption text-muted">Signed in as {session.fullName}</p>
      </header>

      <ClipReveal direction="up" immediate duration={0.8} className="mt-10">
        <dl
          className="grid grid-cols-2 gap-x-6 gap-y-8 border-y border-border py-8 sm:grid-cols-4 lg:grid-cols-7"
          data-testid="employer-stats"
        >
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="eyebrow">{s.label}</dt>
              <dd className="mt-1.5 font-display text-display-sm text-pond-ink tabular-nums">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
      </ClipReveal>

      <section className="mt-10" aria-labelledby="placement-heading">
        <h2 id="placement-heading" className="eyebrow">
          Placement by status
        </h2>
        <ul className="mt-4 max-w-2xl space-y-3" data-testid="placement-bars">
          {rows.map((r) => (
            <li
              key={r.key}
              className="grid grid-cols-[11rem_1fr_2.5rem] items-center gap-3 text-sm"
            >
              <span className="text-muted">{r.label}</span>
              <span className="h-2 w-full bg-moss-100" aria-hidden="true">
                <span
                  className="block h-2 bg-pad-deep"
                  style={{ width: `${Math.round(r.share * 100)}%` }}
                />
              </span>
              <span className="text-right text-pond-ink tabular-nums">
                {r.count}
                <span className="sr-only"> of {counts.invited}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <Tabs defaultValue="invites" className="mt-12">
        <TabsList aria-label="Dashboard sections">
          <TabsTrigger value="invites">Invites</TabsTrigger>
          <TabsTrigger value="offices">Offices</TabsTrigger>
          <TabsTrigger value="stipends">Stipends</TabsTrigger>
          <TabsTrigger value="report">Report</TabsTrigger>
        </TabsList>
        <TabsContent value="invites">
          <InvitesTab
            invites={invites}
            defaultCohort={defaultCohort}
            onRevoke={(email) => setRevoked((prev) => new Set(prev).add(email.toLowerCase()))}
          />
        </TabsContent>
        <TabsContent value="offices">
          <OfficesTab account={account} />
        </TabsContent>
        <TabsContent value="stipends">
          <StipendsTab invites={invites} counts={counts} />
        </TabsContent>
        <TabsContent value="report">
          <ReportTab counts={counts} companySlug={account.slug} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
