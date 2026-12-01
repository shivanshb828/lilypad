# Payments

Lilypad handles all money between tenant and host. The tenant pays the deposit and first month's rent through Lilypad; funds are held until the tenant confirms move-in or a 48-hour window passes with no open dispute, then transferred to the host. Later months are collected automatically. Lilypad earns a platform fee charged to the tenant on top of rent.

Everything here is implemented in `lib/payments/` and exercised by `app/api/webhooks/stripe/route.ts`, cron routes under `app/api/cron/*`, and admin actions. Money state (`bookings`, `payment_intents`, `payouts`, `stipends`) changes only from those places, never from a client-submitted status.

Related code:

| Concern                | File                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------- |
| Fee math and proration | `lib/payments/fees.ts`                                                                |
| State machines         | `lib/payments/state-machine.ts`                                                       |
| Rent schedule          | `lib/payments/schedule.ts`                                                            |
| Idempotency keys       | `lib/payments/idempotency.ts` (re-exported by `stripe.ts`)                            |
| Stripe client          | `lib/payments/stripe.ts` (server-only)                                                |
| Webhook dispatch       | `lib/payments/webhooks.ts`                                                            |
| Webhook endpoint       | `app/api/webhooks/stripe/route.ts`                                                    |
| Schema                 | `db/schema/payments.ts`, `db/schema/bookings.ts`, `db/schema/companies.ts` (stipends) |

Configuration (`lib/env.ts`): `STRIPE_SECRET_KEY` (must start with `sk_test_`), `STRIPE_WEBHOOK_SECRET`, `STRIPE_CONNECT_WEBHOOK_SECRET`, `PLATFORM_FEE_BPS` (default 600), `MOVE_IN_DISPUTE_WINDOW_HOURS` (default 48).

## Stripe model: separate charges and transfers

We use Stripe Connect with Express accounts for hosts and the "separate charges and transfers" flow. The platform account charges the tenant, holds the money in its own balance, and later creates a Transfer to the host's connected account. The two legs are tied together with a `transfer_group`.

| Step                     | Stripe object                                                                                                              | Our row                                                           |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Host onboarding          | Account (Express), Account Link                                                                                            | `users.stripe_connect_account_id`                                 |
| Tenant saves a card      | Customer, PaymentMethod (attached, `setup_future_usage: off_session`)                                                      | `payment_intents.stripe_customer_id`                              |
| Deposit / first month    | PaymentIntent, `capture_method: manual`, `transfer_group: booking:<bookingId>`                                             | `payment_intents` (kind `deposit` / `first_month`)                |
| Payer confirms           | Charge (uncaptured), PaymentIntent status `requires_capture`                                                               | status `authorized`                                               |
| Booking fully authorized | PaymentIntent capture, Charge captured                                                                                     | status `held`, booking `confirmed`                                |
| Recurring rent           | PaymentIntent, `off_session: true`, `confirm: true`, automatic capture, same `transfer_group`                              | kind `recurring_rent`, status `held`                              |
| Employer funds a stipend | PaymentIntent paid by the employer's Customer, automatic capture, no `transfer_group`                                      | kind `stipend_funding`; `stipends.funding_payment_intent_id`      |
| Release to host          | Transfer to the host's connected account, `transfer_group` matching, `source_transaction` set to the Charge when available | `payouts`, intent status `released`                               |
| Refund                   | Refund on the Charge (full or partial)                                                                                     | `payment_intents.refunded_cents`                                  |
| Chargeback               | Dispute (Stripe) on the Charge                                                                                             | `disputes` row with reason `chargeback`, intent status `disputed` |
| Host bank payout         | Payout on the connected account (Stripe-managed schedule)                                                                  | `payouts.paid_at`                                                 |

Why manual capture for the booking payments: the tenant authorizes deposit and first month when the host accepts, but we only capture once every share of a pond booking has authorized. If a pond member never pays by `bookings.payment_due_at`, the other authorizations are cancelled instead of refunded, which avoids Stripe fees and a confusing charge-then-refund on the tenant's statement. A card authorization lasts 7 days, so `payment_due_at` is at most 6 days after acceptance.

Why `transfer_group` and not `destination` charges: with destination charges the money lands on the host's account immediately and a refund after move-in would need to claw it back. Holding in the platform balance is what makes "payment protection" real.

## Payment state machine

`payment_intents.status` uses `paymentStatusEnum`. Transitions are enforced by `assertTransition(from, to)` in `lib/payments/state-machine.ts`; anything not in this table throws `InvalidTransitionError`.

| From                 | To                   | Trigger                                                                                                                                                                |
| -------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pending`            | `authorized`         | Tenant confirms a manual-capture PaymentIntent (`payment_intent.amount_capturable_updated` observed through PaymentIntent retrieval on return, or on the capture cron) |
| `pending`            | `held`               | Webhook `payment_intent.succeeded` for an automatic-capture intent (recurring rent, stipend funding)                                                                   |
| `pending`            | `failed`             | Webhook `payment_intent.payment_failed`                                                                                                                                |
| `pending`            | `cancelled`          | Booking cancelled before payment, or `payment_due_at` passed; webhook `payment_intent.canceled` confirms                                                               |
| `authorized`         | `held`               | Capture succeeds once all shares are authorized; webhook `payment_intent.succeeded`                                                                                    |
| `authorized`         | `failed`             | Capture fails; webhook `payment_intent.payment_failed`                                                                                                                 |
| `authorized`         | `cancelled`          | Booking cancelled before capture (uncaptured authorization released); webhook `payment_intent.canceled`                                                                |
| `held`               | `released`           | Tenant confirms move-in, or the auto-release cron runs at `bookings.auto_release_at`; Transfer created; webhook `transfer.created`                                     |
| `held`               | `partially_refunded` | Admin or cancellation flow issues a partial Refund; webhook `charge.refunded`                                                                                          |
| `held`               | `refunded`           | Full Refund (cancellation before move-in, dispute resolved for tenant); webhook `charge.refunded`                                                                      |
| `held`               | `disputed`           | Tenant opens a Lilypad dispute, or webhook `charge.dispute.created`                                                                                                    |
| `released`           | `partially_refunded` | Admin goodwill refund after release (platform absorbs it, see Partial refunds)                                                                                         |
| `released`           | `refunded`           | Lost chargeback after release; webhook `charge.dispute.closed` with status `lost`                                                                                      |
| `released`           | `disputed`           | Webhook `charge.dispute.created` after the Transfer went out                                                                                                           |
| `partially_refunded` | `refunded`           | Remaining amount refunded                                                                                                                                              |
| `partially_refunded` | `disputed`           | Dispute opened after a partial refund                                                                                                                                  |
| `disputed`           | `held`               | Dispute resolved for host before release, or chargeback `won` before release                                                                                           |
| `disputed`           | `released`           | Dispute resolved for host; Transfer created                                                                                                                            |
| `disputed`           | `partially_refunded` | Dispute resolved split (`refund_cents` and `release_cents` both > 0)                                                                                                   |
| `disputed`           | `refunded`           | Dispute resolved for tenant, or chargeback `lost`                                                                                                                      |
| `failed`             | `pending`            | Retry (recurring rent only, see schedule below)                                                                                                                        |
| `failed`             | `cancelled`          | Retries exhausted and booking cancelled, or booking cancelled while failed                                                                                             |
| `refunded`           | (terminal)           |                                                                                                                                                                        |
| `cancelled`          | (terminal)           |                                                                                                                                                                        |

Timestamps: `authorized_at`, `held_at`, `released_at`, `refunded_at` are set on the matching transition and never cleared.

## Booking state machine

`bookings.status` uses `bookingStatusEnum`, enforced by `assertBookingTransition`.

| From               | To                 | Trigger                                                                               |
| ------------------ | ------------------ | ------------------------------------------------------------------------------------- |
| `requested`        | `accepted`         | Host accepts the request (server action). Sets `host_responded_at`, `payment_due_at`. |
| `requested`        | `cancelled`        | Host declines or tenant withdraws                                                     |
| `accepted`         | `awaiting_payment` | Deposit and first-month PaymentIntents created for every share                        |
| `accepted`         | `cancelled`        | Either party cancels before paying                                                    |
| `awaiting_payment` | `confirmed`        | All shares `held`. Sets `auto_release_at = check_in + MOVE_IN_DISPUTE_WINDOW_HOURS`.  |
| `awaiting_payment` | `cancelled`        | `payment_due_at` passes with an unpaid share, or either party cancels                 |
| `confirmed`        | `active`           | Move-in confirmed by tenant or auto-release cron; funds released                      |
| `confirmed`        | `disputed`         | Dispute opened during the move-in window                                              |
| `confirmed`        | `cancelled`        | Cancellation before move-in (see Cancellations)                                       |
| `active`           | `completed`        | `check_out` passed and no open dispute (cron)                                         |
| `active`           | `disputed`         | Dispute opened mid-stay                                                               |
| `active`           | `cancelled`        | Early termination agreed by both parties or by admin                                  |
| `disputed`         | `active`           | Dispute resolved, stay continues                                                      |
| `disputed`         | `completed`        | Dispute resolved after check-out                                                      |
| `disputed`         | `cancelled`        | Dispute resolved with the stay ending                                                 |
| `completed`        | (terminal)         |                                                                                       |
| `cancelled`        | (terminal)         |                                                                                       |

## Webhooks

Endpoint: `POST /api/webhooks/stripe`. The handler reads the raw request body, verifies the `stripe-signature` header with `stripe.webhooks.constructEvent` against `STRIPE_WEBHOOK_SECRET` and then `STRIPE_CONNECT_WEBHOOK_SECRET` (so one URL can be registered for both the platform endpoint and the "events on connected accounts" endpoint), and calls `handleStripeEvent(event, db)`.

Responses: 200 for `processed` and `skipped`, 400 for a missing or invalid signature, 500 when a handler throws (Stripe retries with backoff for up to 3 days in live mode).

### Idempotency rule

1. Insert `{ id: event.id, type, payload, status: "received" }` into `webhook_events` with `onConflictDoNothing`. If nothing was inserted, a previous delivery already owns this event: return `skipped` and do nothing else.
2. Run the handler for `event.type`.
3. Update the row to `processed` (with `processed_at`) or `failed` (with `error`).

A row left in `failed` is retried by Stripe's redelivery; because step 1 conflicts, the retry is skipped. Operators re-run a failed event by deleting its `webhook_events` row and asking Stripe to resend it, or by replaying from the admin page. Handlers must therefore be safe to run twice: they look up our row by the Stripe id and assert the state transition, so a replay of an already-applied event throws `InvalidTransitionError` rather than double-applying.

Outbound idempotency keys are deterministic and stored on the row:

| Operation                     | Key                                                             | Column                                       |
| ----------------------------- | --------------------------------------------------------------- | -------------------------------------------- |
| PaymentIntent (rent, deposit) | `${kind}:${bookingShareId}:${periodStart}` (`none` for deposit) | `payment_intents.idempotency_key`            |
| PaymentIntent (stipend)       | `stipend_funding:${stipendId}:none`                             | `payment_intents.idempotency_key`            |
| Transfer                      | `payout:${paymentIntentId}` (our UUID)                          | `payouts.idempotency_key`                    |
| Refund                        | `refund:${paymentIntentId}:${n}` (n = 1-based sequence)         | stored in `payment_intents.metadata.refunds` |
| `transfer_group`              | `booking:${bookingId}`                                          | PaymentIntent and Transfer                   |

Both tables carry a unique index on `idempotency_key`, so a second cron run that tries to create the same charge fails at insert time before any Stripe call.

### Events handled

| Event                           | Endpoint | Handler effect                                                                                                                            |
| ------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `payment_intent.succeeded`      | platform | Intent -> `held` (`held_at`, `stripe_charge_id`). Booking -> `confirmed` once every share is held. `stipend_funding` -> stipend `funded`. |
| `payment_intent.payment_failed` | platform | Intent -> `failed` with `failure_code`/`failure_message`. Recurring rent: schedule retry, notify tenant.                                  |
| `payment_intent.canceled`       | platform | Intent -> `cancelled`.                                                                                                                    |
| `charge.refunded`               | platform | `refunded_cents = charge.amount_refunded`; -> `refunded` or `partially_refunded`. Reverse stipend allocations first.                      |
| `charge.dispute.created`        | platform | Intent -> `disputed`; create `disputes` row (reason `chargeback`); booking -> `disputed`; notify admin.                                   |
| `charge.dispute.closed`         | platform | `won`: back to `held`/`released`. `lost`: -> `refunded`; reverse the Transfer if one exists.                                              |
| `transfer.created`              | platform | `payouts` -> `processing`; intent -> `released` (`released_at`).                                                                          |
| `transfer.reversed`             | platform | `payouts` -> `reversed` with reason.                                                                                                      |
| `account.updated`               | connect  | Store `charges_enabled`, `payouts_enabled`, `requirements.currently_due` for the host.                                                    |
| `payout.paid`                   | connect  | `payouts.paid_at` for rows whose Transfer landed in this bank payout.                                                                     |
| `payout.failed`                 | connect  | `payouts` -> `failed`; email host to fix bank details.                                                                                    |

Any other event type is recorded in `webhook_events` and marked `processed` with no effect.

## Fee math

Definitions (all integer cents; `lib/payments/fees.ts`):

- `platformFeeCents = round_half_up(baseCents * PLATFORM_FEE_BPS / 10000)`
- `chargedAmountCents = baseCents + platformFeeCents - stipendAppliedCents`
- `hostAmountCents = baseCents`

The platform fee is charged to the tenant on top of the base. The host always receives the full base. Stripe's processing fee (2.9% + 30 cents on a US card charge, plus Connect fees) is paid by the platform out of its fee; it never reduces the host amount. Rounding is half up at the cent, done in integer arithmetic (`floor((2n + d) / 2d)`) so results never depend on floating point.

Worked examples at 600 bps (6%):

| Base      | Fee     | Tenant pays | Host receives | Stripe fee (approx) | Platform net |
| --------- | ------- | ----------- | ------------- | ------------------- | ------------ |
| $1,500.00 | $90.00  | $1,590.00   | $1,500.00     | $46.41              | $43.59       |
| $2,000.00 | $120.00 | $2,120.00   | $2,000.00     | $61.78              | $58.22       |
| $1.25     | $0.08   | $1.33       | $1.25         | $0.34               | -$0.26       |
| $1.24     | $0.07   | $1.31       | $1.24         | $0.34               | -$0.27       |

The $1.25 row shows the rounding rule: 125 * 600 / 10000 = 7.5 cents, rounded half up to 8. The $1.24 row gives 7.44, rounded to 7. Very small charges lose money because of Stripe's 30 cent minimum; listings have a minimum monthly rent to keep this irrelevant.

Deposits carry no platform fee by default (`feeBps = 0` for kind `deposit`); the fee is on rent only. This is a product decision, not a code constraint, and `computeCharge` accepts any `feeBps`.

### Multi-payer (pond) shares

For a pond booking, `monthlyRentCents` is split across members with `splitShares(totalCents, memberCount)`: each share is `floor(total / n)` and the remainder cents go to index 0, the pond lead. Shares always sum exactly to the rent; the booking row stores one `booking_shares` row per member with `monthly_share_cents`.

| Rent      | Members | Shares                                |
| --------- | ------- | ------------------------------------- |
| $3,000.00 | 3       | $1,000.00 / $1,000.00 / $1,000.00     |
| $3,500.01 | 4       | $875.01 / $875.00 / $875.00 / $875.00 |
| $1.00     | 3       | $0.34 / $0.33 / $0.33                 |

The platform fee is then computed per share, not on the total, so each member sees their own fee on their own receipt. Because of rounding, the sum of per-share fees can differ from the fee on the whole rent by up to `memberCount - 1` cents; this is accepted.

## Move-in hold

1. Booking `confirmed`: every share's deposit and first-month intents are `held`. `bookings.auto_release_at = check_in 00:00 (listing timezone) + MOVE_IN_DISPUTE_WINDOW_HOURS` (48 hours by default).
2. From check-in, the tenant (or any pond member) sees "Confirm move-in". Tapping it sets `move_in_confirmed_at` and releases immediately.
3. A cron (`/api/cron/release-holds`, every 15 minutes) selects bookings with `status = confirmed`, `auto_release_at <= now()`, and no `disputes` row in `open` or `under_review`, and releases them.
4. Release = for each `held` intent on the booking: create a Transfer of `host_amount_cents` to the host's connected account with `transfer_group: booking:<id>` and idempotency key `payout:<paymentIntentId>`, insert a `payouts` row (`scheduled`), and on `transfer.created` mark the intent `released`. Booking -> `active`.
5. The deposit is also held but is not released at move-in. It stays in the platform balance until `check_out + 7 days`; then it is refunded to the tenant unless the host has opened a damage dispute. If the host claims damage, admin resolves it (see Disputes) and the deposit is split accordingly.

If a dispute is open at `auto_release_at`, the cron skips the booking; release happens when the dispute resolves.

## Recurring monthly rent

The schedule is derived, not stored: `buildRentSchedule({ checkIn, checkOut, monthlyCents, chargeLeadDays })` in `lib/payments/schedule.ts` returns the same periods every time it runs, and cron creates `payment_intents` rows for periods whose `scheduledFor` has arrived. The unique idempotency key prevents duplicates.

Rules:

- Periods are anchored on the check-in day of month: check-in June 15 gives periods June 15 to July 15, July 15 to August 15, and so on. A check-in on the 31st clamps to the last day of shorter months without drifting (Jan 31, Feb 28, Mar 31).
- Period 0 is `first_month`, paid at booking with the deposit. Periods 1+ are `recurring_rent`.
- The last period ends on `checkOut` and is prorated by days against the natural month length: `round_half_up(monthlyCents * days / naturalDays)`.
- `scheduledFor = periodStart - chargeLeadDays` (we use 5 days). The charge runs `off_session: true, confirm: true` against the saved payment method and captures automatically.

Example: check-in 2026-06-15, check-out 2026-08-25, $1,500/month, 5 lead days.

| Period | Kind             | Dates                    | Days | Amount    | Charged on |
| ------ | ---------------- | ------------------------ | ---- | --------- | ---------- |
| 0      | `first_month`    | 2026-06-15 to 2026-07-15 | 30   | $1,500.00 | at booking |
| 1      | `recurring_rent` | 2026-07-15 to 2026-08-15 | 31   | $1,500.00 | 2026-07-10 |
| 2      | `recurring_rent` | 2026-08-15 to 2026-08-25 | 10   | $483.87   | 2026-08-10 |

Period 2 is 10 of the 31 days in Aug 15 to Sep 15: 150000 * 10 / 31 = 48387.1, rounded to 48387 cents.

Recurring rent is captured immediately into the platform balance (`held`) and released to the host on `periodStart` by the same release cron, with no move-in hold: the tenant is already living there. If a dispute is open on the booking, the release waits.

On failure (`payment_intent.payment_failed`):

| Attempt | When                 | Who is told                                                                                                                                 |
| ------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | `scheduledFor` (T-5) | Tenant: email with a link to update the card                                                                                                |
| 2       | T-4                  | Tenant                                                                                                                                      |
| 3       | T-1                  | Tenant and host ("rent for period X is late")                                                                                               |
| grace   | T to T+5             | Tenant can pay manually from the dashboard                                                                                                  |
| T+5     | still unpaid         | Host can cancel the remaining stay without penalty; admin is notified; booking may move to `cancelled` with no refund of the current period |

Each retry reuses the same `payment_intents` row (`failed -> pending`) and the same idempotency key with a new PaymentIntent attempt, so there is never more than one open intent per period per share. Card-declined codes that cannot succeed on retry (`card_declined` with `do_not_honor`, `stolen_card`, `pickup_card`) skip straight to attempt 3 messaging.

## Partial refunds

Refunds are prorated by unused days with `prorateRefund({ monthlyCents, periodStart, periodEnd, refundFrom })`: `refundDays = clamp(periodEnd - refundFrom, 0, daysInPeriod)` and `refundCents = round_half_up(monthlyCents * refundDays / daysInPeriod)`.

Who bears the platform fee:

| Situation                                           | Base refunded             | Platform fee                                   | Host                                                   |
| --------------------------------------------------- | ------------------------- | ---------------------------------------------- | ------------------------------------------------------ |
| Cancellation before move-in (any reason, see below) | 100%                      | Refunded in full                               | Nothing was released                                   |
| Dispute resolved for tenant before release          | `refund_cents` as decided | Refunded pro rata to the base refunded         | Receives `release_cents`                               |
| Early move-out agreed with host after release       | Prorated for unused days  | Not refunded                                   | Transfer reversal for the unused portion (host agreed) |
| Goodwill refund by admin after release              | Admin-chosen amount       | Comes out of the platform fee / platform funds | Untouched                                              |

A refund on a `held` intent is a Refund on the Charge from the platform balance. A refund after release needs funds back first: a Transfer reversal (`transfers.createReversal`) for the host portion, then the Refund. Both use the `refund:<paymentIntentId>:<n>` idempotency key.

Example: $1,500 July rent, tenant leaves July 21 with host agreement. Period July 15 to Aug 15 (31 days), unused days 25 (July 21 to Aug 15): 150000 * 25 / 31 = 120967.7, refund $1,209.68. The $90 fee is kept.

## Disputes

Either party can open a dispute from the booking page while the booking is `confirmed`, `active`, or within 7 days after `check_out`. Opening one inserts a `disputes` row and moves the booking to `disputed`; any `held` intents on it move to `disputed` and all releases pause.

| Dispute status    | Meaning                                                       | Set by          |
| ----------------- | ------------------------------------------------------------- | --------------- |
| `open`            | Filed, evidence can still be added by both sides for 72 hours | Tenant or host  |
| `under_review`    | Assigned to an admin (`assigned_admin_id`)                    | Admin claims it |
| `resolved_tenant` | Full refund of the disputed intents                           | Admin           |
| `resolved_host`   | Full release of the disputed intents                          | Admin           |
| `resolved_split`  | `refund_cents` to tenant and `release_cents` to host          | Admin           |
| `withdrawn`       | Opener withdrew before a decision                             | Opener          |

Admin decides by entering `refund_cents` and `release_cents`; the sum must equal the held base of the disputed intents (the platform fee follows the refunded base pro rata). The resolution action refunds, transfers, and then moves each intent `disputed -> refunded | partially_refunded | released | held` and the booking `disputed -> active | completed | cancelled`. Stripe chargebacks (`charge.dispute.created`) create a `disputes` row with reason `chargeback` and are resolved by Stripe's outcome, not by admin.

## Cancellations before move-in

| Who cancels | When                              | Tenant gets back                                 | Host gets          | Notes                                                      |
| ----------- | --------------------------------- | ------------------------------------------------ | ------------------ | ---------------------------------------------------------- |
| Host        | Any time before check-in          | 100% including the platform fee                  | Nothing            | Second host cancellation in a season pauses their listings |
| Tenant      | More than 14 days before check-in | 100% including the platform fee                  | Nothing            | Authorizations not yet captured are simply cancelled       |
| Tenant      | 14 days or fewer before check-in  | Deposit and 50% of first month; fee not refunded | 50% of first month | Transfer created for the host share                        |
| Either      | Pond member drops before capture  | That member's authorization cancelled            | n/a                | Pond re-splits shares (see docs/matching.md) or cancels    |

Intents that are still `authorized` (uncaptured) are cancelled, not refunded. Intents that are `held` are refunded. Booking -> `cancelled` with `cancelled_by` and `cancel_reason`.

## Employer stipends

An employer pledges a stipend per intern (`stipends.amount_cents`, status `pledged`) and funds it by paying a `stipend_funding` PaymentIntent from the employer account's Stripe Customer (invoice-style card or ACH payment). On `payment_intent.succeeded` the stipend becomes `funded` with `remaining_cents = amount_cents`. The money sits in the platform balance, not in a separate account; the `stipends` ledger is the record of what it is for.

At charge time for any of the intern's intents of a kind the stipend allows (`stipends.restrictions.applies_to`, default all three rent/deposit kinds):

1. `computeCharge({ baseCents, feeBps, stipendAvailableCents: stipend.remaining_cents })` gives `stipendAppliedCents = min(remaining, base + fee)`.
2. The tenant's PaymentIntent is created for `chargedAmountCents = base + fee - stipendApplied`. If that is 0, no PaymentIntent is created and the intent row goes straight to `held`.
3. Insert a `stipend_allocations` row `{ stipendId, paymentIntentId, amountCents: stipendApplied }` and decrement `stipends.remaining_cents`. Status moves to `partially_applied`, then `exhausted` at zero.
4. The host still receives the full base on release: the Transfer amount is `host_amount_cents = base`, funded from the platform balance that already holds the stipend money.

Example: $1,500 rent, 6% fee, $1,000 stipend remaining.

| Field                   | Value  |
| ----------------------- | ------ |
| `base_amount_cents`     | 150000 |
| `platform_fee_cents`    | 9000   |
| `stipend_applied_cents` | 100000 |
| `charged_amount_cents`  | 59000  |
| `host_amount_cents`     | 150000 |
| Stipend remaining after | 0      |

Refunds on a stipend-backed intent return the stipend portion first: the `stipend_allocations` row gets `reversed_at` and `remaining_cents` is credited back (status back to `funded` or `partially_applied`), and only the amount above the stipend portion is refunded to the tenant's card. Unused stipend money at the end of the program (`stipends.expires_at`) is returned to the employer as a Refund on the funding charge (status `refunded`) unless the employer chooses to roll it over.

The employer dashboard shows aggregates only (funded, applied, remaining per cohort), never an individual intern's rent or address.

## Legal note

Holding a tenant's money and paying it out later, and describing that as "escrow", carry money-transmission implications in most US states. Stripe Connect's platform balance and our terms of service are structured so that Stripe, a licensed money transmitter, holds the funds and Lilypad acts as the platform, but we have not yet had that reviewed.

Until legal review is complete:

- The UI, emails, and marketing must say "payment protection" and must never use the word "escrow".
- `STRIPE_SECRET_KEY` is validated to start with `sk_test_`; the app cannot be configured with a live key.
- No real money flows. Test cards only.
- Terms must state the hold period, the release conditions, and the dispute process in plain language, matching this document.
