"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Button, EmptyState, Modal, Tag, useToast } from "@/components/ui";
import { buttonClassName } from "@/components/ui/button";
import { demo } from "@/lib/demo/store";
import { formatCents, formatDateRange } from "@/lib/format";
import type { HostListingRow } from "@/lib/host/dashboard";
import { unsplash } from "@/lib/images";

export function ListingsTab({ listings }: { listings: HostListingRow[] }) {
  const { toast } = useToast();
  const [pendingDelete, setPendingDelete] = useState<HostListingRow | null>(null);

  function togglePause(l: HostListingRow) {
    const next = l.status === "active" ? "paused" : "active";
    if (l.isSeed) {
      // Seed listings have no store row yet; copy it in so the status can persist.
      demo.addListing(l);
    }
    demo.setListingStatus(l.slug, next);
    toast({
      title: next === "paused" ? "Listing paused" : "Listing active again",
      description:
        next === "paused"
          ? "It is hidden from search until you resume it."
          : "It shows in search again.",
    });
  }

  function confirmDelete() {
    if (!pendingDelete) return;
    demo.removeListing(pendingDelete.slug);
    toast({ title: "Listing deleted", description: pendingDelete.title });
    setPendingDelete(null);
  }

  if (listings.length === 0) {
    return (
      <EmptyState
        eyebrow="No listings yet"
        title="Your place is not listed."
        body="Listing takes about ten minutes and you can pause it any time."
        action={
          <Link href="/host/listings/new" className={buttonClassName("primary")}>
            List your place
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="text-sm text-muted">
          Paused listings leave search right away and come back when you resume them.
        </p>
        <Link href="/host/listings/new" className={buttonClassName("primary", "sm")}>
          New listing
        </Link>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[44rem] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th scope="col" className="eyebrow py-3 pr-4 font-medium">
                Listing
              </th>
              <th scope="col" className="eyebrow py-3 pr-4 font-medium">
                Status
              </th>
              <th scope="col" className="eyebrow py-3 pr-4 text-right font-medium">
                Views
              </th>
              <th scope="col" className="eyebrow py-3 pr-4 text-right font-medium">
                Requests
              </th>
              <th scope="col" className="eyebrow py-3 text-right font-medium">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {listings.map((l) => {
              const cover = l.photos[0];
              return (
                <tr
                  key={l.slug}
                  className="border-b border-border align-top"
                  data-testid="host-listing-row"
                >
                  <td className="py-4 pr-4">
                    <div className="flex gap-4">
                      <div className="relative hidden aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-sm bg-moss-100 sm:block">
                        {cover ? (
                          <Image
                            src={unsplash(cover.id, { w: 320, q: 60 })}
                            alt=""
                            fill
                            sizes="96px"
                            className="object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/listings/${l.slug}`}
                          className="font-display text-[1.125rem] leading-snug text-pond-ink underline-offset-4 hover:underline"
                        >
                          {l.title}
                        </Link>
                        <p className="mt-1 text-caption text-muted">
                          {l.neighborhood}, {l.cityName}. {formatCents(l.priceCents)}/mo.{" "}
                          {formatDateRange(l.availableFrom, l.availableTo)}.
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 pr-4">
                    <Tag
                      tone={l.status === "active" ? "green" : "neutral"}
                      className={
                        l.status === "active"
                          ? "border-transparent bg-leap-lime text-pond-ink"
                          : undefined
                      }
                    >
                      {l.status === "active" ? "Active" : "Paused"}
                    </Tag>
                  </td>
                  <td className="py-4 pr-4 text-right text-muted tabular-nums">{l.sampleViews}</td>
                  <td className="py-4 pr-4 text-right text-muted tabular-nums">
                    {l.sampleRequests}
                  </td>
                  <td className="py-4">
                    <div className="flex flex-wrap justify-end gap-1">
                      <Link
                        href={`/host/listings/${l.slug}/edit`}
                        className={buttonClassName("ghost", "sm")}
                      >
                        Edit<span className="sr-only"> {l.title}</span>
                      </Link>
                      <Button variant="ghost" size="sm" onClick={() => togglePause(l)}>
                        {l.status === "active" ? "Pause" : "Resume"}
                        <span className="sr-only"> {l.title}</span>
                      </Button>
                      {l.isSeed ? null : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-danger hover:bg-petal"
                          onClick={() => setPendingDelete(l)}
                        >
                          Delete<span className="sr-only"> {l.title}</span>
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete this listing?"
        description={pendingDelete?.title}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingDelete(null)}>
              Keep it
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Delete listing
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          It leaves search right away. Requests that are already accepted keep their details. There
          is no undo.
        </p>
      </Modal>
    </div>
  );
}
