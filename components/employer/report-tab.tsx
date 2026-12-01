"use client";

import { Download } from "lucide-react";
import { Button, useToast } from "@/components/ui";
import { aggregateCsv, placementRows, type AggregateCounts } from "@/lib/employer/aggregate";
import { formatCents } from "@/lib/format";
import { PrivacyLine } from "./privacy-line";

export function ReportTab({
  counts,
  companySlug,
}: {
  counts: AggregateCounts;
  companySlug: string;
}) {
  const { toast } = useToast();
  const rows = placementRows(counts);

  function download() {
    const csv = aggregateCsv(counts);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lilypad-${companySlug}-placement.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast({
      title: "Report downloaded",
      description: "Two columns: status and count. Nothing personal in it.",
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-display-sm">Report</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">
            The export is built from the numbers on this page and nothing else. Share it internally
            without a privacy review.
          </p>
        </div>
        <Button variant="secondary" onClick={download}>
          <Download strokeWidth={1.5} aria-hidden="true" />
          Export aggregate CSV
        </Button>
      </div>

      <table className="mt-6 w-full max-w-lg border-collapse text-sm">
        <caption className="sr-only">Rows included in the export</caption>
        <thead>
          <tr className="text-left">
            <th
              scope="col"
              className="border-b border-border-strong py-2 pr-4 text-caption font-medium tracking-wide text-muted uppercase"
            >
              status
            </th>
            <th
              scope="col"
              className="border-b border-border-strong py-2 text-right text-caption font-medium tracking-wide text-muted uppercase"
            >
              count
            </th>
          </tr>
        </thead>
        <tbody>
          <Row k="invited" v={counts.invited} />
          <Row k="accepted" v={counts.accepted} />
          {rows.map((r) => (
            <Row key={r.key} k={r.key} v={r.count} />
          ))}
          <Row k="stipend_pledged_usd" v={formatCents(counts.stipendPledgedCents)} />
          <Row k="stipend_funded_usd" v={formatCents(counts.stipendFundedCents)} />
          <Row k="stipend_applied_usd" v={formatCents(counts.stipendAppliedCents)} />
          <Row k="stipend_remaining_usd" v={formatCents(counts.stipendRemainingCents)} />
        </tbody>
      </table>
      <PrivacyLine />
    </div>
  );
}

function Row({ k, v }: { k: string; v: string | number }) {
  return (
    <tr className="border-b border-border">
      <td className="py-2.5 pr-4 font-mono text-[13px] text-pond-ink">{k}</td>
      <td className="py-2.5 text-right tabular-nums">{v}</td>
    </tr>
  );
}
