import Link from "next/link";
import { Tag, type TagTone } from "@/components/ui/tag";
import { formatCents, formatDateRange } from "@/lib/format";
import type { PondStatus } from "@/lib/matching";
import {
  GENDER_PREFERENCE_LABEL,
  POND_STATUS_LABEL,
  acceptedMembers,
  type PondMemberStatus,
  type PondRecord,
} from "@/lib/ponds/ponds";

export const STATUS_TONE: Record<PondStatus, TagTone> = {
  forming: "green",
  locked: "neutral",
  reserved: "pink",
  booked: "pink",
  dissolved: "neutral",
};

export const MEMBERSHIP_LABEL: Record<PondMemberStatus, string> = {
  accepted: "Member",
  applied: "Applied",
  invited: "Invited",
  declined: "Declined",
  left: "Left",
};

export function PondCard({
  pond,
  viewerStatus,
  viewerIsLead = false,
}: {
  pond: PondRecord;
  /** The signed-in user's membership, if any. */
  viewerStatus?: PondMemberStatus;
  viewerIsLead?: boolean;
}) {
  const accepted = acceptedMembers(pond).length;
  return (
    <article
      data-testid="pond-card"
      className="flex h-full flex-col justify-between gap-5 rounded-sm border border-border bg-white p-5"
    >
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={STATUS_TONE[pond.status]}>{POND_STATUS_LABEL[pond.status]}</Tag>
          {pond.genderPreference !== "any" ? (
            <Tag>{GENDER_PREFERENCE_LABEL[pond.genderPreference]}</Tag>
          ) : null}
          {viewerStatus ? (
            <Tag tone="green" className="ml-auto">
              {viewerIsLead ? "You lead" : MEMBERSHIP_LABEL[viewerStatus]}
            </Tag>
          ) : null}
        </div>
        <h3 className="mt-4 font-display text-display-sm text-pond-ink">
          <Link
            href={`/ponds/${pond.id}`}
            className="rounded-xs underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-pad"
          >
            {pond.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted">
          {pond.cityName}, {formatDateRange(pond.checkIn, pond.checkOut)}
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <div>
            <dt className="text-caption text-muted">Per person</dt>
            <dd className="text-pond-ink">
              {formatCents(pond.budgetMinCents)} to {formatCents(pond.budgetMaxCents)}
            </dd>
          </div>
          <div>
            <dt className="text-caption text-muted">Members</dt>
            <dd className="text-pond-ink">
              {accepted} of {pond.targetSize} accepted
            </dd>
          </div>
          {pond.listing ? (
            <div className="col-span-2">
              <dt className="text-caption text-muted">Unit</dt>
              <dd className="text-pond-ink">{pond.listing.title}</dd>
            </div>
          ) : null}
        </dl>
      </div>
      <Link
        href={`/ponds/${pond.id}`}
        className="text-[15px] text-water-iris underline-offset-4 hover:underline"
        aria-label={`View ${pond.name}`}
      >
        View
      </Link>
    </article>
  );
}
