"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Tag, useToast, type TagTone } from "@/components/ui";
import { formatCents, formatDateRange } from "@/lib/format";
import type { EmployerInvite } from "@/lib/employer/invites";
import { AddInternsModal } from "./add-interns-modal";
import { PrivacyLine } from "./privacy-line";

const STATUS: Record<EmployerInvite["status"], { label: string; tone: TagTone }> = {
  pending: { label: "Pending", tone: "neutral" },
  accepted: { label: "Accepted", tone: "green" },
  revoked: { label: "Revoked", tone: "pink" },
};

export function InvitesTab({
  invites,
  defaultCohort,
  onRevoke,
}: {
  invites: EmployerInvite[];
  defaultCohort: string;
  onRevoke: (email: string) => void;
}) {
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const example = invites.find((i) => i.status === "pending") ?? invites[0];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-display-sm">Invites</h2>
          <p className="mt-1 text-sm text-muted">
            {invites.length === 0
              ? "No interns invited yet."
              : `${invites.length} ${invites.length === 1 ? "intern" : "interns"}. Each row is one invite link.`}
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>Add interns</Button>
      </div>

      {invites.length > 0 ? (
        <div className="mt-6 hidden overflow-x-auto md:block">
          <table
            className="w-full min-w-[56rem] border-collapse text-sm"
            data-testid="invites-table"
          >
            <thead>
              <tr className="text-left">
                <Th>Email</Th>
                <Th>Cohort</Th>
                <Th>Office</Th>
                <Th>Dates</Th>
                <Th className="text-right">Stipend</Th>
                <Th>Status</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {invites.map((i) => {
                const s = STATUS[i.status];
                return (
                  <tr key={i.code} className="border-b border-border align-top">
                    <Td className="font-medium text-pond-ink">{i.email}</Td>
                    <Td>{i.cohort || "—"}</Td>
                    <Td>{i.officeName ?? "Unassigned"}</Td>
                    <Td className="whitespace-nowrap">
                      {i.startDate && i.endDate ? formatDateRange(i.startDate, i.endDate) : "—"}
                    </Td>
                    <Td className="text-right tabular-nums">{formatCents(i.stipendCents)}</Td>
                    <Td>
                      <Tag tone={s.tone}>{s.label}</Tag>
                    </Td>
                    <Td className="text-right whitespace-nowrap">
                      {i.status === "pending" ? (
                        <>
                          <Button
                            variant="link"
                            size="sm"
                            onClick={() =>
                              toast({
                                title: "Invite resent",
                                description: `A new link went to ${i.email}. The earlier link keeps working until they accept.`,
                              })
                            }
                          >
                            Resend
                          </Button>
                          <Button
                            variant="link"
                            size="sm"
                            className="ml-4 text-lotus-deep"
                            onClick={() => {
                              onRevoke(i.email);
                              toast({
                                title: "Invite revoked",
                                description: `${i.email} can no longer use the link, and the pledged stipend is cancelled.`,
                              });
                            }}
                          >
                            Revoke
                          </Button>
                        </>
                      ) : i.status === "accepted" ? (
                        <span className="text-caption text-muted">
                          Verified; removal needs an admin
                        </span>
                      ) : null}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {invites.length > 0 ? (
        <ul
          className="mt-6 divide-y divide-border border-y border-border md:hidden"
          data-testid="invites-list"
        >
          {invites.map((i) => {
            const s = STATUS[i.status];
            return (
              <li key={i.code} className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 font-medium break-words text-pond-ink">{i.email}</p>
                  <Tag tone={s.tone} className="shrink-0">
                    {s.label}
                  </Tag>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {i.cohort || "No cohort"}. {i.officeName ?? "Office unassigned"}.
                </p>
                <p className="mt-1 text-sm text-muted">
                  {i.startDate && i.endDate
                    ? formatDateRange(i.startDate, i.endDate)
                    : "Dates to confirm"}
                  . Stipend {formatCents(i.stipendCents)}.
                </p>
                {i.status === "pending" ? (
                  <div className="mt-2 flex gap-5">
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() =>
                        toast({
                          title: "Invite resent",
                          description: `A new link went to ${i.email}. The earlier link keeps working until they accept.`,
                        })
                      }
                    >
                      Resend
                    </Button>
                    <Button
                      variant="link"
                      size="sm"
                      className="text-lotus-deep"
                      onClick={() => {
                        onRevoke(i.email);
                        toast({
                          title: "Invite revoked",
                          description: `${i.email} can no longer use the link, and the pledged stipend is cancelled.`,
                        });
                      }}
                    >
                      Revoke
                    </Button>
                  </div>
                ) : i.status === "accepted" ? (
                  <p className="mt-2 text-caption text-muted">Verified; removal needs an admin</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      {example ? (
        <p className="mt-6 text-sm text-muted">
          Try an invite link as an intern:{" "}
          <Link
            href={`/invite/${example.code}`}
            className="text-water-iris underline-offset-4 hover:underline"
            data-testid="example-invite-link"
          >
            /invite/{example.code}
          </Link>{" "}
          ({example.email}). Accepting it signs this browser in as that intern.
        </p>
      ) : null}

      <AddInternsModal
        open={addOpen}
        onOpenChange={setAddOpen}
        defaultCohort={defaultCohort}
        existingEmails={new Set(invites.map((i) => i.email.toLowerCase()))}
      />
      <PrivacyLine />
    </div>
  );
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      scope="col"
      className={`border-b border-border-strong py-2 pr-4 text-caption font-medium tracking-wide text-muted uppercase ${className}`}
    >
      {children}
    </th>
  );
}

function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`py-3 pr-4 ${className}`}>{children}</td>;
}
