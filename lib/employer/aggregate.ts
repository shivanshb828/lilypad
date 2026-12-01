/**
 * Aggregate placement counts for the employer dashboard. Takes invites in,
 * returns integers and sums only. No function here ever returns an email,
 * a name, a listing, or an address, and the CSV export is built from the
 * counts alone.
 */
import type { EmployerInvite, PlacementStatus } from "./invites";

export type AggregateCounts = {
  invited: number;
  accepted: number;
  pending: number;
  housed: number;
  searching: number;
  notStarted: number;
  stipendPledgedCents: number;
  stipendFundedCents: number;
  stipendAppliedCents: number;
  stipendRemainingCents: number;
};

/**
 * Rules: revoked invites are excluded everywhere. Pledged = every live
 * invite's stipend. Funded = stipends of accepted interns (the employer funds
 * on acceptance). Applied = stipends of housed interns, which are fully used
 * on the first charge because every seed rent is above the stipend.
 */
export function aggregateCounts(invites: EmployerInvite[]): AggregateCounts {
  const live = invites.filter((i) => i.status !== "revoked");
  const accepted = live.filter((i) => i.status === "accepted");
  const by = (p: PlacementStatus) => accepted.filter((i) => i.placement === p);
  const sum = (xs: EmployerInvite[]) => xs.reduce((t, i) => t + i.stipendCents, 0);

  const pledged = sum(live);
  const funded = sum(accepted);
  const applied = sum(by("housed"));
  return {
    invited: live.length,
    accepted: accepted.length,
    pending: live.length - accepted.length,
    housed: by("housed").length,
    searching: by("searching").length,
    notStarted: by("not_started").length,
    stipendPledgedCents: pledged,
    stipendFundedCents: funded,
    stipendAppliedCents: applied,
    stipendRemainingCents: funded - applied,
  };
}

export type PlacementRow = { key: string; label: string; count: number; share: number };

/** Rows for the "Placement by status" bars. Shares are of invited and sum to 1 when invited > 0. */
export function placementRows(counts: AggregateCounts): PlacementRow[] {
  const total = counts.invited;
  const row = (key: string, label: string, count: number): PlacementRow => ({
    key,
    label,
    count,
    share: total === 0 ? 0 : count / total,
  });
  return [
    row("housed", "Housed", counts.housed),
    row("searching", "Searching", counts.searching),
    row("not_started", "Accepted, not started", counts.notStarted),
    row("pending", "Invite pending", counts.pending),
  ];
}

function csvCell(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** Two columns, status and count. Money rows are whole dollars. */
export function aggregateCsv(counts: AggregateCounts): string {
  const rows: [string, number][] = [
    ["invited", counts.invited],
    ["accepted", counts.accepted],
    ["pending", counts.pending],
    ["housed", counts.housed],
    ["searching", counts.searching],
    ["not_started", counts.notStarted],
    ["stipend_pledged_usd", Math.round(counts.stipendPledgedCents / 100)],
    ["stipend_funded_usd", Math.round(counts.stipendFundedCents / 100)],
    ["stipend_applied_usd", Math.round(counts.stipendAppliedCents / 100)],
    ["stipend_remaining_usd", Math.round(counts.stipendRemainingCents / 100)],
  ];
  return ["status,count", ...rows.map(([k, v]) => `${csvCell(k)},${csvCell(v)}`)].join("\n") + "\n";
}
