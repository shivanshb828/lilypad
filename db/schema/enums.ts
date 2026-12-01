import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["tenant", "host", "employer_admin", "admin"]);

export const genderEnum = pgEnum("gender", ["woman", "man", "nonbinary", "prefer_not_to_say"]);

export const genderRestrictionEnum = pgEnum("gender_restriction", [
  "any",
  "women_only",
  "men_only",
]);

export const verificationTypeEnum = pgEnum("verification_type", [
  "edu_email",
  "offer_letter",
  "employer_invite",
  "identity",
]);

export const verificationStatusEnum = pgEnum("verification_status", [
  "pending",
  "verified",
  "rejected",
  "expired",
]);

export const roomTypeEnum = pgEnum("room_type", ["entire_place", "private_room", "shared_room"]);

export const listingStatusEnum = pgEnum("listing_status", [
  "draft",
  "pending_review",
  "active",
  "paused",
  "booked",
  "archived",
]);

export const availabilityStatusEnum = pgEnum("availability_status", [
  "available",
  "blocked",
  "booked",
]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "requested",
  "accepted",
  "awaiting_payment",
  "confirmed",
  "active",
  "completed",
  "cancelled",
  "disputed",
]);

export const paymentKindEnum = pgEnum("payment_kind", [
  "deposit",
  "first_month",
  "recurring_rent",
  "stipend_funding",
]);

/** Mirrors the state machine in docs/payments.md. */
export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "authorized",
  "held",
  "released",
  "refunded",
  "partially_refunded",
  "disputed",
  "failed",
  "cancelled",
]);

export const payoutStatusEnum = pgEnum("payout_status", [
  "scheduled",
  "processing",
  "paid",
  "failed",
  "reversed",
]);

export const disputeStatusEnum = pgEnum("dispute_status", [
  "open",
  "under_review",
  "resolved_tenant",
  "resolved_host",
  "resolved_split",
  "withdrawn",
]);

export const pondStatusEnum = pgEnum("pond_status", [
  "forming",
  "locked",
  "reserved",
  "booked",
  "dissolved",
]);

export const pondMemberStatusEnum = pgEnum("pond_member_status", [
  "invited",
  "applied",
  "accepted",
  "declined",
  "left",
  "removed",
]);

export const pondMemberRoleEnum = pgEnum("pond_member_role", ["lead", "member"]);

export const sleepScheduleEnum = pgEnum("sleep_schedule", ["early", "flexible", "late"]);

export const smokingPreferenceEnum = pgEnum("smoking_preference", ["never", "outside_only", "ok"]);

export const commuteModeEnum = pgEnum("commute_mode", ["walk", "bike", "transit", "drive"]);

export const bedroomPreferenceEnum = pgEnum("bedroom_preference", ["private_only", "shared_ok"]);

export const inviteStatusEnum = pgEnum("invite_status", [
  "pending",
  "accepted",
  "revoked",
  "expired",
]);

export const employerMemberRoleEnum = pgEnum("employer_member_role", ["owner", "admin", "viewer"]);

export const stipendStatusEnum = pgEnum("stipend_status", [
  "pledged",
  "funded",
  "partially_applied",
  "exhausted",
  "refunded",
  "cancelled",
]);

export const reviewKindEnum = pgEnum("review_kind", ["tenant_reviews_host", "host_reviews_tenant"]);

export const reportStatusEnum = pgEnum("report_status", [
  "open",
  "reviewing",
  "actioned",
  "dismissed",
]);

export const webhookStatusEnum = pgEnum("webhook_status", [
  "received",
  "processed",
  "failed",
  "skipped",
]);
