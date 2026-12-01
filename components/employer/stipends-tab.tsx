"use client";

import { useState } from "react";
import { Button, EmptyState, Modal, MoneyBreakdown, type MoneyLine } from "@/components/ui";
import { formatCents } from "@/lib/format";
import type { EmployerInvite } from "@/lib/employer/invites";
import type { AggregateCounts } from "@/lib/employer/aggregate";
import { PrivacyLine } from "./privacy-line";

export function StipendsTab({
  invites,
  counts,
}: {
  invites: EmployerInvite[];
  counts: AggregateCounts;
}) {
  const [open, setOpen] = useState(false);
  const live = invites.filter((i) => i.status !== "revoked");
  const unfundedCents = counts.stipendPledgedCents - counts.stipendFundedCents;

  const byCohort = new Map<string, number>();
  for (const i of live) byCohort.set(i.cohort, (byCohort.get(i.cohort) ?? 0) + i.stipendCents);
  const lines: MoneyLine[] = [...byCohort.entries()].map(([cohort, cents]) => ({
    label: cohort || "No cohort",
    cents,
    muted: true,
  }));
  lines.push({ label: "Already funded", cents: -counts.stipendFundedCents, muted: true });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-display-sm">Stipends</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Funded stipends are applied to each intern&rsquo;s deposit, first month, and recurring
            rent before their card is charged. Whatever is left comes back 30 days after the program
            ends.
          </p>
        </div>
        <Button onClick={() => setOpen(true)} disabled={live.length === 0}>
          Fund stipends
        </Button>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-6 border-y border-border py-6 sm:grid-cols-4">
        <Money label="Pledged" cents={counts.stipendPledgedCents} />
        <Money label="Funded" cents={counts.stipendFundedCents} />
        <Money label="Applied" cents={counts.stipendAppliedCents} />
        <Money label="Remaining" cents={counts.stipendRemainingCents} />
      </dl>

      {live.length === 0 ? (
        <EmptyState
          className="mt-6"
          title="No stipends pledged."
          body="Invite interns first; each invite carries a stipend amount you can change."
        />
      ) : (
        <div className="mt-6 hidden overflow-x-auto md:block">
          <table className="w-full min-w-[40rem] border-collapse text-sm">
            <thead>
              <tr className="text-left">
                <th
                  scope="col"
                  className="border-b border-border-strong py-2 pr-4 text-caption font-medium tracking-wide text-muted uppercase"
                >
                  Intern
                </th>
                <th
                  scope="col"
                  className="border-b border-border-strong py-2 pr-4 text-caption font-medium tracking-wide text-muted uppercase"
                >
                  Cohort
                </th>
                <th
                  scope="col"
                  className="border-b border-border-strong py-2 pr-4 text-right text-caption font-medium tracking-wide text-muted uppercase"
                >
                  Pledged
                </th>
                <th
                  scope="col"
                  className="border-b border-border-strong py-2 pr-4 text-right text-caption font-medium tracking-wide text-muted uppercase"
                >
                  Applied
                </th>
                <th
                  scope="col"
                  className="border-b border-border-strong py-2 text-right text-caption font-medium tracking-wide text-muted uppercase"
                >
                  Remaining
                </th>
              </tr>
            </thead>
            <tbody>
              {live.map((i) => {
                const funded = i.status === "accepted";
                const applied = funded && i.placement === "housed" ? i.stipendCents : 0;
                return (
                  <tr key={i.code} className="border-b border-border">
                    <td className="py-3 pr-4 font-medium text-pond-ink">{i.email}</td>
                    <td className="py-3 pr-4">{i.cohort || "—"}</td>
                    <td className="py-3 pr-4 text-right tabular-nums">
                      {formatCents(i.stipendCents)}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums">{formatCents(applied)}</td>
                    <td className="py-3 text-right tabular-nums">
                      {funded ? (
                        formatCents(i.stipendCents - applied)
                      ) : (
                        <span className="text-muted">Not funded</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {live.length > 0 ? (
        <ul className="mt-6 divide-y divide-border border-y border-border md:hidden">
          {live.map((i) => {
            const funded = i.status === "accepted";
            const applied = funded && i.placement === "housed" ? i.stipendCents : 0;
            return (
              <li key={i.code} className="py-4">
                <p className="font-medium break-words text-pond-ink">{i.email}</p>
                <p className="mt-1 text-sm text-muted">{i.cohort || "No cohort"}</p>
                <dl className="mt-2 grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <dt className="text-caption text-muted">Pledged</dt>
                    <dd className="tabular-nums">{formatCents(i.stipendCents)}</dd>
                  </div>
                  <div>
                    <dt className="text-caption text-muted">Applied</dt>
                    <dd className="tabular-nums">{formatCents(applied)}</dd>
                  </div>
                  <div>
                    <dt className="text-caption text-muted">Remaining</dt>
                    <dd className="tabular-nums">
                      {funded ? formatCents(i.stipendCents - applied) : "Not funded"}
                    </dd>
                  </div>
                </dl>
              </li>
            );
          })}
        </ul>
      ) : null}

      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Fund stipends"
        description="One payment covers every pledged stipend that is not funded yet."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Close
            </Button>
            <Button disabled aria-describedby="fund-note">
              Pay with Stripe
            </Button>
          </>
        }
      >
        <MoneyBreakdown lines={lines} total={Math.max(unfundedCents, 0)} totalLabel="Due now" />
        <p id="fund-note" className="mt-4 text-caption text-muted">
          Funding opens once your interns have accepted. Pay by card or ACH through Stripe; the
          money is applied to each accepted intern&rsquo;s rent before their card is charged.
        </p>
      </Modal>
      <PrivacyLine />
    </div>
  );
}

function Money({ label, cents }: { label: string; cents: number }) {
  return (
    <div>
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1.5 font-display text-display-sm text-pond-ink tabular-nums">
        {formatCents(cents)}
      </dd>
    </div>
  );
}
