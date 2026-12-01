/**
 * Plain-language copy for engine outputs: hard-constraint reason codes,
 * lock failures, and drop-out actions. Never includes another member's
 * raw answers; the only specifics are the viewer's own budget position,
 * the pond's own settings, and the unit's facts.
 */
import {
  REASON,
  MIN_POND_SIZE,
  type GenderRestriction,
  type MemberLeftAction,
} from "@/lib/matching";

export type ExplainContext = {
  /** The viewer's user id, so "your" wording is used where the reason names them. */
  viewerId?: string;
  /** The viewer's budget window, cents, to say above or below. */
  viewerBudget?: { minCents: number; maxCents: number };
  /** The share the viewer would pay, cents, when a unit is attached. */
  viewerShareCents?: number;
  /** The pond's gender preference, for the gender reason. */
  pondGenderPreference?: GenderRestriction;
  /** The unit's gender restriction, for the listing reason. */
  listingGenderRestriction?: GenderRestriction;
};

const GENDER_WORD: Record<GenderRestriction, string> = {
  any: "any gender",
  women_only: "women only",
  men_only: "men only",
};

/** One sentence for a reason code from checkHardConstraints or canLock. */
export function explainReason(reason: string, ctx: ExplainContext = {}): string {
  const [code, detail = ""] = reason.split(":", 2) as [string, string?];
  switch (code) {
    case REASON.cityMismatch:
      return "City: not everyone is in the same city.";
    case REASON.listingCityMismatch:
      return "City: the unit is in a different city.";
    case REASON.noDateOverlap:
      return "Dates: the stay windows do not overlap, even with flex days.";
    case REASON.dateWindowTooShort: {
      const [days, min] = detail.split("<");
      return `Dates: the shared window is ${days} days, under the ${min} day minimum.`;
    }
    case REASON.budgetRangesDisjoint:
      return "Budget: the per-person ranges do not overlap.";
    case REASON.budgetShareOutOfRange: {
      if (ctx.viewerId && detail === ctx.viewerId) {
        if (ctx.viewerBudget && typeof ctx.viewerShareCents === "number") {
          return ctx.viewerShareCents > ctx.viewerBudget.maxCents
            ? "Budget: this pond's share is above your max."
            : "Budget: this pond's share is below your min.";
        }
        return "Budget: this pond's share is outside your range.";
      }
      return "Budget: the share is outside a member's range.";
    }
    case REASON.genderPreferenceConflict: {
      if (ctx.pondGenderPreference && ctx.pondGenderPreference !== "any") {
        return `Gender: this pond is ${GENDER_WORD[ctx.pondGenderPreference]}.`;
      }
      if (ctx.viewerId && detail === ctx.viewerId) {
        return "Gender: your preference does not match everyone here.";
      }
      return "Gender: a member's preference does not match the group.";
    }
    case REASON.listingGenderRestriction: {
      const r = ctx.listingGenderRestriction;
      return r && r !== "any"
        ? `Gender: the unit is ${GENDER_WORD[r]}.`
        : "Gender: the unit's restriction does not fit the group.";
    }
    case REASON.smokingConflict:
      return "Smoking: a never-smoker and a smoker cannot share a unit.";
    case REASON.bedroomsInsufficient: {
      const [required, has] = detail.split(">");
      return `Bedrooms: the group needs ${required}, the unit has ${has}.`;
    }
    case REASON.listingDisallowsGroups:
      return "Groups: this unit does not take groups.";
    case "below_minimum":
      return `Size: at least ${MIN_POND_SIZE} accepted members are needed.`;
    default:
      return `Not compatible (${code}).`;
  }
}

export function explainReasons(reasons: readonly string[], ctx: ExplainContext = {}): string[] {
  return Array.from(new Set(reasons.map((r) => explainReason(r, ctx))));
}

/** What happens next after the viewer leaves, in one or two sentences. */
export function memberLeftMessage(
  action: MemberLeftAction,
  nameOf: (userId: string) => string,
): string {
  const newLead = (id: string | null) => (id ? ` ${nameOf(id)} becomes lead.` : "");
  switch (action.type) {
    case "noop":
      return "Nothing changes; the pond is already dissolved.";
    case "dissolve":
      return "You were the last member. The pond dissolves.";
    case "remove_member":
      return `You left the pond. Your seat reopens.${newLead(action.newLeadUserId)}`;
    case "unlock":
      return action.reason === "below_minimum"
        ? `The pond drops below ${MIN_POND_SIZE} members. It unlocks and reopens suggestions.${newLead(action.newLeadUserId)}`
        : `The remaining shares leave someone's budget. The pond unlocks and reopens suggestions.${newLead(action.newLeadUserId)}`;
    case "recompute_shares":
      return `The remaining members' shares are recomputed.${newLead(action.newLeadUserId)}`;
    case "open_replacement_window":
      return `The pond has 48 hours to find a replacement before the booking request is withdrawn.${newLead(action.newLeadUserId)}`;
    case "hold_share_obligation":
      return `Your share stays due until the host approves a replacement.${newLead(action.newLeadUserId)}`;
  }
}
