# Lilypad product requirements (v1)

Status: draft for the parallel build. Source of truth for scope. Companion docs: `docs/payments.md` (payment state machine and fee math), `docs/matching.md` (pond scoring and group formation), `docs/ROADMAP.md` (who builds what, in which order), `docs/competitor-subleaps.md` (parity source). Engineering conventions live in `CLAUDE.md`.

Conventions in this document: money is USD integer cents in code and shown as dollars in the UI. Dates are ISO `YYYY-MM-DD`. "Verified" always means a row in `verifications` with status `verified` and the matching cached flag on `users`. Story IDs (`PAY-01`, `EMP-01`, `POND-01`, `PAR-01`, `ADM-01`) are stable and can be referenced from tests and commits.

---

## 1. Summary and positioning

**Problem.** Every summer, tens of thousands of interns need two to three months of housing in a handful of expensive cities, and tens of thousands of students leave furnished apartments empty for the same months. Today the two sides find each other on .edu listing boards, Facebook groups, and Discord servers. None of these hold money, verify who is on the other end beyond an email domain, protect a deposit, or help three strangers rent a three-bedroom unit together. Interns wire deposits to people they have never met; students hand keys to tenants they cannot vet; most of the supply (whole 2 to 4 bedroom units) does not match most of the demand (individuals).

**Who it is for.** Four roles. Tenants are interns and students looking for a 1 to 4 month stay near an office or campus. Hosts are students subletting their own place while they are away. Employer admins run an intern program and want their class housed without becoming a housing desk. Lilypad admins run verification, moderation, and dispute resolution. Launch is seven US cities with dense intern populations and student housing stock: Los Angeles (Westwood), San Francisco, San Jose, Berkeley, New York, Chicago, and Champaign-Urbana.

**Why we win.** SubLeaps is a free .edu listing board: search, a map, and messaging, with no payments, no deposit protection, no lease tools, no roommate matching, and no employer relationships. Lilypad is the transaction layer. Money moves through Lilypad with the deposit and first month held until the tenant confirms move-in, later months collected automatically, and a dispute path with a human reviewer. Employers bring their whole intern class, fund stipends into the same payment rail, and get a verified-intern badge that makes their interns better tenants. Ponds turn individual demand into group demand so whole units get rented. We charge the tenant a 6% fee on rent; SubLeaps charges nothing and protects nothing. We also match SubLeaps on every listing-board feature so nobody has to leave for the basics.

---

## 2. Goals and non-goals for v1

### Goals

| #   | Goal                                                                                                                                                        | How we will know                                                                                                     |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| G1  | A verified tenant can find a listing, request it, pay the deposit and first month through Lilypad, and move in with funds held until confirmation.          | End-to-end Playwright flow passes in Stripe test mode; `bookings` reach `confirmed` then `active` via webhooks only. |
| G2  | A verified host can list a place in under 10 minutes, onboard to Stripe Express, and receive a payout after move-in confirmation.                           | Listing form has every field in section 5d; `payouts` reach `paid` for a seeded booking.                             |
| G3  | An employer can invite an intern class, fund stipends, and watch aggregate placement without seeing any individual's address or payment.                    | Employer dashboard renders counts only; RLS tests prove no PII leaks.                                                |
| G4  | Individual interns can form a pond, pick a multi-bedroom listing, and book it with each member paying their share.                                          | Pond reaches `booked` with one `booking_share` per member and one paid `first_month` intent per share.               |
| G5  | Parity with SubLeaps on verification, listings, search, map, city and university pages, messaging, saved listings, profiles, dashboards, and content pages. | Every item in section 5d has a passing acceptance test.                                                              |
| G6  | The interface reads as editorial, high-end real estate, and passes WCAG AA, reduced-motion, and the performance budgets in section 7.                       | qa-reviewer sign-off on every landed feature.                                                                        |

### Non-goals (explicit, v1)

- No real money. Stripe stays in test mode until legal review of money transmission and fund holding is complete (section 10). The UI never says "escrow".
- No native mobile app. The web app is responsive down to 360px wide.
- No long-term leases or lease generation. Stays are 30 to 180 days. We do not produce or sign lease documents; the host's own sublet agreement, if any, is uploaded as a reference document only.
- No landlord or property-manager accounts. Hosts are students subletting their own place. Companies that own buildings are out of scope.
- No roommate matching outside ponds. Matching exists only to form a pond for a specific multi-bedroom stay. There is no general "find a roommate" feature.
- No international. US cities, USD, US Stripe accounts, US phone numbers only.
- No background checks, no identity document verification beyond what Stripe Express requires of hosts (`identity` verification type exists in the schema for later, not v1).
- No referral program (tracked in the roadmap backlog).
- No utilities billing, no insurance products, no renter screening reports.

---

## 3. User roles

Role is `users.role` (`tenant`, `host`, `employer_admin`, `admin`). A single person can act as both tenant and host (a student who sublets their Berkeley apartment and rents in New York); the `host` role is granted the first time a user publishes a listing and never removes tenant abilities. Role and verification flags are server-managed; a trigger rejects client updates to them.

### 3.1 Tenant (intern or student)

|             |                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Who         | An intern or student looking for a 30 to 180 day stay. Most are solo; many want a pond.                                                                                                                                                                                                                                                                                                   |
| Must verify | At least one of: `.edu` email OTP (sets `isEduVerified`), employer invite code (sets `isInternVerified` and `companyId`), or uploaded offer letter reviewed by an admin (sets `isInternVerified`). Browsing needs no verification. Messaging a host, saving, joining a pond, and requesting a booking require one verification. Paying requires a Stripe Customer with a saved card.      |
| Can do      | Search and view listings; save listings; message hosts; set matching preferences; create, join, and leave ponds; request bookings alone or as a pond lead; pay deposit, first month, and recurring rent; confirm move-in; open disputes; cancel per policy; review the host after a completed stay; report listings and users; block users; edit profile; delete account.                 |
| Can see     | Public listing data with the address masked to neighborhood and jittered pin until a booking is accepted; the full address once their booking is `accepted` or later; their own bookings, payments, receipts, and disputes; pond-mates' first name, university, company badge, and match reasons, never their raw lifestyle answers; their own stipend balance if an employer funded one. |
| Cannot see  | Other tenants' bookings or payments; host payout details; employer dashboards; admin queues.                                                                                                                                                                                                                                                                                              |

### 3.2 Host (student subletter)

|             |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Who         | A verified student subletting their own apartment or room for a defined window.                                                                                                                                                                                                                                                                                                                                                                                                    |
| Must verify | `.edu` email OTP is required to publish. Stripe Express onboarding (`stripeConnectOnboarded`) is required before a listing can accept a booking request; a listing can be drafted and published without it, but "Request to book" is disabled and the host sees a persistent prompt. The host attests that their lease allows subletting (`leaseAllowsSublet`).                                                                                                                    |
| Can do      | Create, edit, pause, resume, archive, and delete listings; upload up to 20 photos; block dates; set deposit, price, original price, terms, house rules, gender restriction, group permission; respond to booking requests (accept or decline within 48 hours); message tenants; see the host dashboard (listings, requests, upcoming stays, payouts, ledger); open a dispute against a tenant; review the tenant after a stay; cancel a booking (with consequences in section 5a). |
| Can see     | Tenant's full name, university, company badge, verification flags, and message history once a request exists; which pond members are on a group booking and each member's share amount; their own payouts and the platform fee taken from each payment; the tenant's payment status per period (paid, failed, pending), never card details.                                                                                                                                        |
| Cannot see  | Tenant's stipend source or employer; other hosts' listings' private data; tenants' lifestyle answers.                                                                                                                                                                                                                                                                                                                                                                              |

### 3.3 Employer admin

|             |                                                                                                                                                                                                                                                                                                                                   |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Who         | A recruiter, program manager, or people-ops person at a company with an intern class. One company can have several employer accounts (one per program). Membership roles: `owner`, `admin`, `viewer`.                                                                                                                             |
| Must verify | Work email OTP on a domain in `companies.emailDomains` (admin-approved on first sign-up for a new company). Owners also complete Stripe Customer setup before funding stipends.                                                                                                                                                   |
| Can do      | Create an employer account; add offices (address and coordinates for commute matching); invite interns by email list or CSV with cohort, office, dates, and stipend amount; revoke pending invites; fund stipends (card or ACH in test mode); see the employer dashboard; export an aggregate CSV report; add and remove members. |
| Can see     | Their own invite list (email, status, cohort, office, stipend amount, accepted date); aggregate placement counts by status (invited, joined, searching, in a pond, request sent, housed, stay complete); aggregate stipend funded, applied, remaining; office list.                                                               |
| Cannot see  | Any intern's listing, address, neighborhood, host, booking dates, payment amounts, card, pond-mates, or lifestyle answers. Not even for interns they invited. This is enforced in RLS and in the dashboard queries, which return counts only.                                                                                     |

### 3.4 Lilypad admin

|             |                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Who         | Lilypad staff. `users.role = 'admin'`, set only via a direct DB update or seed.                                                                                                                                                                                                                                                                                                                                       |
| Must verify | Lilypad work email OTP. No self-service path to this role.                                                                                                                                                                                                                                                                                                                                                            |
| Can do      | Review offer-letter and new-company verifications; approve, reject, or request changes on listings in `pending_review`; pause or archive any listing; resolve disputes with a refund-to-tenant, release-to-host, or split; handle reports (dismiss, warn, suspend user, remove listing); deactivate users; trigger manual payout retries; view `webhook_events`; edit cities, universities, companies, and amenities. |
| Can see     | Everything, including full addresses, payment ledgers, and uploaded documents. Every admin action is logged with `reviewedBy`, `resolvedBy`, or `assignedAdminId` plus a timestamp.                                                                                                                                                                                                                                   |
| Cannot do   | Change a money state outside `lib/payments/` admin actions (no raw status edits from the admin UI); see raw card numbers (Stripe never exposes them).                                                                                                                                                                                                                                                                 |

---

## 4. Core flows

### 4.1 Sign up and verify

1. Visitor enters an email on `/sign-up`. Any email is accepted at this step.
2. Supabase sends a 6-digit OTP. Visitor enters it. `handle_new_user` trigger creates the `users` row.
3. If the email domain matches `universities.emailDomains`, the server inserts a `verifications` row of type `edu_email` with status `verified`, sets `users.universityId` and `isEduVerified = true`.
4. Otherwise the user lands on `/verify` with three options: (a) add a `.edu` email (sends a second OTP to that address, verified on entry, stored on `verifications.email`); (b) enter an employer invite code; (c) upload an offer letter (PDF or image, private `verification-docs` bucket) which creates a `verifications` row of type `offer_letter` with status `pending`.
5. Invite code path: the code is looked up in `intern_invites`; if `pending` and not expired, the invite becomes `accepted`, `internUserId` is set, a `verifications` row of type `employer_invite` with status `verified` is inserted, `users.companyId` and `isInternVerified = true` are set, and any `stipends` row with that `inviteId` is attached to the user.
6. Offer letter path: an admin reviews in the verification queue and sets `verified` (with `companyId`, `startDate`, `endDate`) or `rejected` (with `rejectionReason`). The user gets an email either way.
7. Profile completion: full name, username, optional photo, optional bio, optional gender (used only for gender-restricted listings and pond preferences).

### 4.2 Create a listing

1. Verified host opens `/host/listings/new`. If not edu-verified, they are sent to `/verify` first.
2. Step 1, place: address (autocomplete via Mapbox), unit, room type, bedrooms, bathrooms, beds available, max occupants, furnished, square feet (optional). The server geocodes, stores `lat`/`lng`, computes `publicLat`/`publicLng` (about 150 m jitter, deterministic per listing), and sets `nearestUniversityId`.
3. Step 2, dates and price: available from and to, minimum stay (default 30 days), term tags, monthly sublet price, original rent (optional; drives the discount badge), deposit, utilities included or estimate.
4. Step 3, details: title, description, amenities (multi-select from `amenities`), house rules, pets, smoking, gender restriction (`any`, `women_only`, `men_only`), allow groups, lease-allows-sublet attestation.
5. Step 4, photos: upload 3 to 20 photos to `listing-photos/<listingId>/`; set cover; drag to reorder. Alt text is prefilled from the title and editable.
6. Review and publish. A host's first listing goes to `pending_review`; later listings go straight to `active`. Either way the host sees a status line, not a modal.
7. After publishing, the host is prompted to finish Stripe Express onboarding if `stripeConnectOnboarded` is false.
8. Host can later edit any field, pause (`paused`, hidden from search), resume, archive (`archived`, hidden, kept for records), or delete (only when no booking exists past `requested`).

### 4.3 Search and view a listing

1. Visitor opens `/search` or a city page. Default query: the city from the URL, dates empty, radius 10 miles.
2. Results render as a list (left, paginated 24 per page) and a Mapbox map (right) with price pins; on narrow screens a toggle switches between the two.
3. Filters: city or address with radius, date range, price range, room type, bedrooms, bathrooms, amenities, gender restriction, term, guest capacity, furnished, pets, allows groups. Sort: recommended (default), price low to high, price high to low, newest, biggest discount, distance to my office (only when the user has an office set).
4. Clicking a card opens `/listings/[slug]` with a shared-element transition on the cover photo.
5. The detail page shows photos, price with discount, dates, terms, room details, amenities, house rules, host card (first name, university, verification flags, response time), neighborhood map with a jittered circle (never a pin at the exact point), similar listings, and the actions: Save, Message host, Request to book, Report, Share.
6. The street address is masked. The public view (`listings_public`) exposes `neighborhood`, `city`, `state`, `publicLat`, `publicLng`. The full `addressLine1`, `lat`, `lng` are returned only when `can_view_listing_address` is true (host, admin, or a party to a booking at `accepted` or later).

### 4.4 Message a host

1. Verified tenant clicks "Message host" on a listing.
2. If a conversation between these two users about this listing exists, open it; otherwise create `conversations` (with `listingId`) and two `conversation_participants`.
3. Tenant types a message; the server action inserts into `messages`; the trigger updates `lastMessageAt` and `lastMessagePreview`.
4. Both sides subscribe to Realtime `postgres_changes` on `messages` filtered by `conversation_id`; RLS delivers only to participants.
5. Unread counts come from `lastReadAt`. Opening a thread updates it.
6. Either participant can block the other (`user_blocks`), which hides the thread from the blocker and prevents the blocked user from sending. Either can report the other from the thread header.
7. System messages (`isSystem = true`) are inserted on booking request, accept, decline, payment held, move-in confirmed, and dispute opened.

### 4.5 Request and pay for a booking

1. Tenant picks check-in and check-out on the listing page (constrained to `listing_availability`, `minStayDays`, and `maxOccupants`), sees the price breakdown, writes a request message, and submits. `bookings` row created with status `requested` and a money snapshot (`monthlyRentCents`, `depositCents`, `platformFeeBps`). One `booking_shares` row for the tenant at 100%.
2. Host gets an email and in-app notification; the conversation receives a system message. Host accepts or declines within 48 hours; no response auto-declines.
3. On accept: status `accepted`, `hostRespondedAt` set, `paymentDueAt = now + 72h`, the full address becomes visible to the tenant, dates are soft-held (`listing_availability` row with status `blocked` linked to the booking).
4. Tenant opens `/bookings/[id]/pay`. Checkout shows: deposit, first month's rent, Lilypad fee (6% of the first month's rent), stipend applied (if any), total charged today, and what will be charged later and when. Status moves to `awaiting_payment` when the tenant lands here.
5. Tenant enters a card (Stripe Elements) with `setup_future_usage: off_session`. The server creates two Stripe PaymentIntents (`deposit`, `first_month`) with deterministic idempotency keys and a `payment_intents` row each in `pending`.
6. Webhooks: `payment_intent.processing` or `.amount_capturable_updated` moves to `authorized`; `payment_intent.succeeded` moves to `held`. When both intents are `held`, the booking becomes `confirmed`, `autoReleaseAt = checkIn + 48h`, availability row becomes `booked`, listing becomes `booked` if no beds remain.
7. If `paymentDueAt` passes with intents not `held`, the booking is `cancelled` with reason `payment_timeout`, the hold is removed, and both sides are notified.
8. On check-in day the booking becomes `active`. The tenant sees "Confirm you moved in" on their dashboard and by email.
9. Tenant taps confirm (sets `moveInConfirmedAt`) or 48 hours pass with no dispute (`autoReleaseAt` cron). Either way, `first_month` and `deposit` intents move to `released`, a `payouts` row is created and a Stripe Transfer is made to the host's Connect account for `hostAmountCents`.
10. Recurring rent: for each subsequent period starting on the monthly anniversary of check-in, a `recurring_rent` intent is created with `scheduledFor = periodStart - 3 days`. A cron charges the saved card off-session, the fee is included, the stipend is applied if remaining. On `succeeded` it goes to `held` and releases to the host on `periodStart` (no 48 hour hold after the first month). Failures follow section 5a.
11. On check-out the booking becomes `completed`; both sides get a review prompt.

### 4.6 Host onboarding to Stripe Express

1. Host clicks "Set up payouts" (host dashboard or after publishing).
2. Server creates a Stripe Express account (`stripeConnectAccountId`) if none and an Account Link; the host is redirected to Stripe.
3. Host completes identity and bank details on Stripe's hosted page and returns to `/host/payouts/return`.
4. `account.updated` webhook sets `stripeConnectOnboarded = true` when `charges_enabled` and `payouts_enabled` are both true. The UI polls the account status on the return page until then.
5. If Stripe later requires more information, the webhook flips the flag back to false and the host sees the prompt again; payouts stay `scheduled` until re-onboarded.

### 4.7 Dispute flow

1. A party to an `active`, `confirmed`, or `completed` booking opens `/bookings/[id]/dispute`, picks a reason (`not_as_described`, `could_not_access`, `host_cancelled`, `damage`, `other`), writes a description, and uploads up to 10 evidence photos to `dispute-evidence/<userId>/`.
2. `disputes` row created with status `open`; booking becomes `disputed`; any `held` intent for this booking stays held and the auto-release cron skips it; scheduled recurring intents are paused.
3. Both parties and the admin queue are notified. The other party can add a response and evidence within 72 hours.
4. An admin assigns themselves (`assignedAdminId`, status `under_review`), reads the thread, and resolves with one of `resolved_tenant` (refund `refundCents` to the tenant), `resolved_host` (release `releaseCents` to the host), or `resolved_split` (both amounts, summing to the disputed total). `resolution` text is required.
5. The server performs the refund and/or transfer through `lib/payments/`; intents become `refunded`, `partially_refunded`, or `released`; the booking returns to its prior status or becomes `cancelled` when the resolution ends the stay.
6. The opener can withdraw before resolution (`withdrawn`), which resumes the normal release schedule.

### 4.8 Employer onboarding, invites, and stipend funding

1. Recruiter signs up on `/employers` with a work email. If the domain matches a known company, the account is created immediately; otherwise an admin approves the new company within one business day (`verifications` row is not used; instead `companies` is created by the admin and the user is attached).
2. Recruiter creates an employer account (name, billing email, program dates, default stipend), becomes `owner`, and adds at least one office with an address (geocoded to `offices.lat`/`lng`).
3. Recruiter invites interns: paste emails or upload a CSV with columns `email, cohort, office, start_date, end_date, stipend`. Each row creates an `intern_invites` row with a unique 8-character code, `expiresAt = programEndDate`, and a `stipends` row in `pledged` for the amount. Invite emails are sent via Resend.
4. Recruiter funds stipends: picks pledged stipends (or all), sees the total, pays by card or ACH (test mode) through a `stipend_funding` payment intent with the employer account's `stripeCustomerId`. On `succeeded`, each covered stipend becomes `funded` with `remainingCents = amountCents` and `fundedAt` set.
5. Intern accepts the invite (section 4.1 step 5). The stipend becomes attached to them and shows on their dashboard as "Housing stipend from <Company>: $X remaining".
6. At checkout the stipend is applied (section 5b). `stipend_allocations` records every application; stipend status moves to `partially_applied` and then `exhausted`.
7. Dashboard shows aggregate counts (section 5b). Unused stipend money is refunded to the employer 30 days after `programEndDate` (status `refunded`), or earlier when the recruiter cancels a stipend before any allocation (`cancelled`).

### 4.9 Pond creation and matching

1. Verified tenant fills `/ponds/preferences`: city, dates with flex days, per-person budget range, company and office (prefilled from invite), max commute minutes and mode, gender and gender preference, bedroom preference, sleep schedule, cleanliness, guests, smoking, a short introduction, and the `isDiscoverable` toggle. Stored in `matching_preferences` (one row per user, RLS: own row only).
2. `/ponds` shows two things: suggested people (tenants whose preferences pass hard constraints, ranked by score) and open ponds in the same city that the user passes hard constraints for.
3. Each suggestion shows first name, university, verified-intern badge, a 0 to 100 score, and the top three reasons in plain words. Raw answers are never shown.
4. User creates a pond (name, target size 2 to 6, dates, budget range, gender preference, open or invite-only, accepts suggestions) and becomes `lead`. A pond conversation is created.
5. Lead invites suggested people (`pond_members.status = invited`) or people apply to an open pond (`applied`). Lead accepts or declines. Accepted members join the pond chat. Scores are recomputed on each membership change for the whole group, not pairwise only.
6. When accepted members equal `targetSize`, the lead locks the pond (`locked`, `lockedAt`). Locking freezes membership and asks each member to confirm their share split (equal by default; the lead can set per-room amounts that sum to the listing rent).
7. Forming ponds expire at `expiresAt` (default 30 days after creation, extendable once) and become `dissolved`.

### 4.10 Pond group booking with split shares

1. A locked pond browses listings with `allowsGroups = true`, `bedrooms >= targetSize` (or `bedsAvailable >= targetSize` when `bedroomPreference = shared_ok` for everyone), and dates covering the pond's window. The lead picks one (`ponds.listingId`).
2. Lead sets room assignments and shares (`pond_members.shareCents`, `roomLabel`). Every member confirms in the pond chat with a one-tap confirmation. All must confirm within 72 hours or the pick is cleared.
3. Lead submits the booking request. `bookings` row with `pondId`, `tenantId = lead`; one `booking_shares` row per member with `monthlyShareCents` and `depositShareCents` summing to the listing totals. Pond becomes `reserved`.
4. Host sees the request as a group: member count, each member's first name, university, verification badges, and share. Host accepts or declines the whole group.
5. On accept each member gets their own `/bookings/[id]/pay` with their own two intents (`deposit`, `first_month` on their share, fee of 6% on their rent share, own stipend applied). `paymentDueAt = now + 72h` for all.
6. When every share's intents are `held`, the booking becomes `confirmed` and the pond `booked`. If any share is unpaid at the deadline, the booking is `cancelled`, paid members are refunded in full including fee, and the pond returns to `locked` with a note on who did not pay.
7. Move-in confirmation needs any one member to confirm, or 48 hours. Release transfers the sum of all shares. Recurring rent is charged per share on the same schedule.
8. Drop-outs at each stage follow section 5c.

### 4.11 Review after stay

1. Twenty-four hours after check-out, both parties get an email and dashboard prompt.
2. Each writes a 1 to 5 rating and a body (tenant reviews host and listing; host reviews tenant). One review per author per booking (unique index).
3. Reviews are hidden until both sides submit or 14 days pass (`publishedAt`), then shown on the listing (host reviews) and the user's profile (as seen by hosts evaluating a request).
4. Reviews can be edited until published, never after. Reviews that violate the content policy can be removed by an admin via the reports queue.

---

## 5. User stories with acceptance criteria

Format: story, then "Acceptance" with testable statements. Each story maps to at least one unit test and, where it has a UI, one Playwright spec in `tests/e2e/`.

### 5a. Differentiator 1: Payments and payment protection

Fee rule for v1: the platform fee is 6% (`platformFeeBps = 600`) of each rent charge (first month and each recurring month), charged to the tenant on top of rent, rounded half-up to the cent. No fee on the deposit. The host receives `baseAmountCents`; Stripe processing costs come out of the platform fee. `docs/payments.md` specifies rounding and edge cases; if the two documents disagree, fix `payments.md` to match this rule or raise it as an open question.

**PAY-01. As a tenant, I want to pay the deposit and first month through Lilypad so that my money is held until I have actually moved in.**

Acceptance:

- Given an `accepted` booking, when the tenant opens `/bookings/[id]/pay`, then the page lists deposit, first month's rent, Lilypad fee, stipend applied, and total charged today as separate lines in dollars, each equal to the server's computed values.
- Given a successful card entry, when the tenant submits, then two `payment_intents` rows exist (`kind = deposit`, `kind = first_month`) with `status = pending`, `idempotencyKey = "<kind>:<bookingShareId>:<periodStart|deposit>"`, and `chargedAmountCents = baseAmountCents + platformFeeCents - stipendAppliedCents`.
- Given the webhook `payment_intent.succeeded` for both intents, when it is processed, then each intent has `status = held` and `heldAt` set and the booking has `status = confirmed` and `autoReleaseAt = checkIn + 48h`.
- Given the booking is `confirmed`, when the host views it, then the host sees "Payment held" and the amounts, never card details.
- Given a client sends a request to set `payment_intents.status` directly, when RLS is evaluated, then the request is denied (no client update policy exists on money tables).

**PAY-02. As a tenant, I want funds held rather than paid out immediately so that I have recourse if the place is not what was listed.**

Acceptance:

- Given a `held` intent, when no move-in confirmation or auto-release has occurred, then no `payouts` row exists for that intent and no Stripe Transfer has been created.
- Given a `held` intent, when a dispute is opened on the booking, then the auto-release cron skips the booking and `releasedAt` stays null.
- Given a listing detail page, when it renders, then the copy explains the hold in one sentence that names the deposit, the first month, and 48 hours (for example "Your deposit and first month stay with Lilypad until you confirm you have moved in, or 48 hours after check-in.").

**PAY-03. As a tenant, I want to confirm I moved in so that the host gets paid and the stay is on record.**

Acceptance:

- Given an `active` booking, when the tenant visits `/bookings/[id]`, then a "Confirm you moved in" action is visible from check-in day until `autoReleaseAt`.
- Given the tenant confirms, when the action completes, then `moveInConfirmedAt` is set, both `held` intents become `released` with `releasedAt`, one `payouts` row per intent exists in `scheduled` or `processing`, and the host and tenant each receive an email.
- Given a tenant who is not a party to the booking, when they call the confirm action with that booking id, then the action returns `{ ok: false }` and nothing changes.
- Given a pond booking, when any accepted member confirms, then the whole booking is treated as confirmed.

**PAY-04. As a tenant, I want funds to release automatically 48 hours after check-in if I do nothing so that a forgotten tap does not withhold the host's rent.**

Acceptance:

- Given a `confirmed` or `active` booking with `autoReleaseAt` in the past and no dispute in `open` or `under_review`, when the release cron runs, then the booking's `held` intents are released and payouts are created exactly as in PAY-03, and `moveInConfirmedAt` is set to `autoReleaseAt`.
- Given the cron runs twice for the same booking, when the second run executes, then no duplicate payouts or transfers are created (idempotency key on `payouts`).
- Given a booking with an open dispute, when the cron runs, then it is skipped and a structured log line with `bookingId` and `reason = "dispute_open"` is written.
- Given the tenant dashboard, when a booking is within the 48 hour window, then the remaining time is shown as a countdown in hours.

**PAY-05. As a tenant, I want later months charged automatically to my saved card so that I do not have to remember rent day.**

Acceptance:

- Given a `confirmed` booking longer than one period, when the booking is confirmed, then one `recurring_rent` intent per remaining period exists with `periodStart`, `periodEnd`, `scheduledFor = periodStart - 3 days`, and `status = pending`.
- Given a period's `scheduledFor` has passed, when the charge cron runs, then a Stripe PaymentIntent is created off-session against `stripeCustomerId` with the saved payment method and the deterministic idempotency key; the fee is 6% of the period rent; the stipend is applied if `remainingCents > 0`.
- Given the charge succeeds, when the webhook is processed, then the intent is `held`, and on `periodStart` the release cron releases it and creates a payout.
- Given a prorated final period (check-out before a full month), when intents are generated, then the final period's `baseAmountCents` is `monthlyRentCents * days / daysInPeriod`, rounded half-up, and the unit test covers 28, 30, and 31 day months.
- Given the tenant dashboard, when it renders, then upcoming charges are listed with date and amount before they happen.

**PAY-06. As a tenant, I want a failed recurring payment handled with retries and clear messages so that one declined card does not end my stay.**

Acceptance:

- Given `payment_intent.payment_failed`, when processed, then the intent has `status = failed`, `failureCode`, and `failureMessage`, and the tenant gets an email and dashboard banner with a "Update card" action.
- Given a failed intent, when the retry cron runs, then it retries at +2 days and +5 days after the first failure using a new Stripe PaymentIntent with the suffix `:retry1` / `:retry2` on the idempotency key; the original `payment_intents` row is updated rather than duplicated.
- Given the second retry fails, when processed, then the host is notified, the booking shows "Rent overdue" to both parties, and the booking appears in the admin dispute queue under "overdue" so an admin can cancel it.
- Given the tenant updates their card before a retry, when the retry runs, then it uses the new default payment method.
- Given a `stipend_funding` intent fails, when processed, then the covered stipends return to `pledged` and the employer owner is notified.

**PAY-07. As a tenant, I want a partial refund when I cancel early so that cancellation terms are clear before I pay.**

Acceptance (policy table; the same table is rendered on the checkout page and in Terms):

| When the tenant cancels                  | Deposit          | First month | Fee         |
| ---------------------------------------- | ---------------- | ----------- | ----------- |
| Before host accepts                      | not charged      | not charged | not charged |
| After paying, 14+ days before check-in   | 100% refund      | 100% refund | 100% refund |
| After paying, within 14 days of check-in | 100% refund      | 50% refund  | no refund   |
| After check-in                           | per dispute only | no refund   | no refund   |

- Given the tenant cancels a `confirmed` booking 20 days before check-in, when the action completes, then both intents are `refunded`, `refundedCents = chargedAmountCents`, the booking is `cancelled` with `cancelledBy = tenant`, and the availability row is removed.
- Given the tenant cancels 5 days before check-in, when the action completes, then the deposit intent is `refunded`, the first-month intent is `partially_refunded` with `refundedCents = baseAmountCents / 2` rounded half-up, and the fee is retained.
- Given a stipend covered part of a refunded charge, when the refund is made, then the stipend portion is returned to the stipend (`stipend_allocations.reversedAt` set, `remainingCents` increased) and only the card portion is refunded to the tenant.
- Given the host cancels at any time after accepting, when the action completes, then the tenant receives a 100% refund including fee, the listing is set to `paused`, and the host's profile records a cancellation count visible to admins.
- Given recurring intents exist, when a booking is cancelled, then all `pending` recurring intents become `cancelled` and no further charges occur.

**PAY-08. As a tenant or host, I want to open a dispute so that a human reviews the problem before money moves.**

Acceptance:

- Given a booking in `confirmed`, `active`, or `completed` (within 14 days of check-out), when a party opens `/bookings/[id]/dispute`, then the form requires a reason from the fixed list and a description of at least 40 characters, and accepts up to 10 images.
- Given the form is submitted, when the action completes, then a `disputes` row exists with `status = open`, the booking is `disputed`, all `held` intents stay held, all `pending` recurring intents have `scheduledFor` cleared, and both parties plus the admin queue are notified.
- Given a dispute is `open`, when the other party opens it, then they can add one response with evidence within 72 hours; after that only admins can add notes.
- Given the opener withdraws, when the action completes, then `status = withdrawn`, the booking returns to its prior status, and the release schedule resumes.
- Given a user who is not a party, when they attempt to read the dispute, then RLS returns zero rows.

**PAY-09. As an admin, I want to resolve a dispute with a refund, a release, or a split so that outcomes are explicit and auditable.**

Acceptance:

- Given a dispute in `open`, when an admin opens it in `/admin/disputes/[id]`, then they see the booking, both parties, the full address, all evidence, the message thread, and every intent with amounts and statuses.
- Given the admin chooses "Refund tenant", when they submit with `refundCents`, then the server refunds through Stripe, the intents become `refunded` or `partially_refunded`, `status = resolved_tenant`, `resolvedAt` and `resolution` are set, and both parties are emailed the resolution text.
- Given the admin chooses "Release to host", when they submit, then the intents are released and a payout is created, `status = resolved_host`.
- Given the admin chooses "Split", when they submit `refundCents + releaseCents` not equal to the held total, then the form shows a validation error and nothing changes.
- Given an admin action, when it runs, then it goes through `lib/payments/` functions and a structured log line `[payments] dispute resolved` with `disputeId`, `bookingId`, `adminId`, and amounts is written.

**PAY-10. As a host, I want to receive my payout after move-in confirmation so that I am paid for the stay without chasing anyone.**

Acceptance:

- Given a released intent, when the payout job runs, then a Stripe Transfer for `hostAmountCents` is created to `stripeConnectAccountId` with `idempotencyKey = "payout:<paymentIntentId>"`, and the `payouts` row moves `scheduled -> processing -> paid` as `transfer.created` and `transfer.paid` (or balance availability) arrive.
- Given the transfer fails, when the webhook is processed, then `status = failed` with `failureReason`, the host is emailed, and an admin can retry from `/admin/payouts`.
- Given the host is not onboarded (`stripeConnectOnboarded = false`), when release happens, then the payout stays `scheduled` and the host dashboard shows "Finish payout setup to receive $X".
- Given a transfer is reversed by Stripe, when the webhook is processed, then `status = reversed` and the admin queue is notified.

**PAY-11. As a host, I want to onboard to Stripe Express inside Lilypad so that I can accept bookings and get paid to my bank account.**

Acceptance:

- Given a host with no `stripeConnectAccountId`, when they click "Set up payouts", then a Stripe Express account is created with `type = express`, `country = US`, and the user is redirected to an Account Link with `refresh_url` and `return_url` on Lilypad.
- Given the host returns, when `/host/payouts/return` loads, then it shows the current account status and, once `account.updated` reports `charges_enabled` and `payouts_enabled`, `stripeConnectOnboarded = true` and the page shows "Payouts active".
- Given a listing whose host is not onboarded, when a tenant views it, then "Request to book" is disabled with the text "This host is finishing payout setup" and messaging still works.
- Given Stripe requires new information later, when `account.updated` reports `requirements.currently_due` non-empty, then the flag becomes false and the host sees the prompt again.

**PAY-12. As a tenant or host, I want receipts and a ledger so that I can see every charge, hold, release, refund, and payout for a booking.**

Acceptance:

- Given a booking, when either party opens `/bookings/[id]/payments`, then they see a table of every intent for their side: kind, period, base, fee (tenant only), stipend applied (tenant only), charged, status, and timestamps for authorized, held, released, refunded.
- Given a host, when they open `/host/payouts`, then they see every payout with amount, status, scheduled date, paid date, and the booking it belongs to, plus a total per month.
- Given any `held`, `released`, or `refunded` event, when it occurs, then a receipt email is sent via Resend with the same line items, and the same email can be re-sent from the ledger.
- Given a tenant, when they view the ledger, then no host payout amounts or Stripe ids are shown; given a host, when they view it, then no tenant stipend source or fee breakdown is shown.

**PAY-13. As a tenant, I want to see the fee before I pay so that there are no surprises at checkout.**

Acceptance:

- Given a listing detail page, when it renders a price, then it shows the monthly rent and, directly beneath, "plus 6% Lilypad fee" with the dollar amount for one month.
- Given the booking request form, when dates are chosen, then a breakdown shows first month, deposit, fee, total due at acceptance, and the recurring monthly amount including fee.
- Given the checkout page, when it renders, then the fee line reads "Lilypad fee (6% of rent)" and the sum of lines equals the Stripe PaymentIntent amounts to the cent.
- Given `platformFeeBps` is changed in config, when a new booking is created, then the snapshot on the booking uses the new value and existing bookings are unchanged.

**PAY-14. As Lilypad, I want the product to say "payment protection" and never "escrow" so that we do not represent ourselves as a licensed escrow agent.**

Acceptance:

- Given the whole `app/`, `components/`, and `emails/` trees, when `grep -ri "escrow"` runs in CI, then it returns zero matches outside `docs/`.
- Given any UI copy about held funds, when reviewed, then it uses "payment protection", "held", or "released" and names the specific amount and timing.
- Given the Terms page, when it renders, then it includes a section titled "Payment protection" that states funds are held by Lilypad's payment processor and released on confirmation, with the cancellation table from PAY-07.

### 5b. Differentiator 2: Employer partnerships

**EMP-01. As a recruiter, I want to sign up with my work email and create an employer account so that my intern class can use Lilypad.**

Acceptance:

- Given `/employers/sign-up`, when a user enters an email on a domain in `companies.emailDomains`, then after OTP they land on a create-account form prefilled with the company name.
- Given an unknown domain, when they enter it, then they see "We will confirm your company within one business day" and an admin queue item is created; the user cannot create invites until an admin attaches a company.
- Given the create-account form, when submitted with name, billing email, and program dates, then an `employer_accounts` row exists, the user has `role = employer_admin`, and an `employer_members` row with `role = owner` exists.
- Given a free-mail domain (`gmail.com`, `outlook.com`, and a short blocklist), when entered, then the form rejects it with "Use your work email".

**EMP-02. As a recruiter, I want to invite my intern class by pasting emails or uploading a CSV so that every intern gets verified in one step.**

Acceptance:

- Given `/employer/invites/new`, when the recruiter pastes up to 500 emails or uploads a CSV with `email, cohort, office, start_date, end_date, stipend`, then the server validates every row (RFC email, office name matches an office, dates inside program dates, stipend as dollars) and shows per-row errors before anything is created.
- Given a valid batch, when confirmed, then one `intern_invites` row per email exists with a unique 8-character uppercase code, `status = pending`, `expiresAt = programEndDate`, and one `stipends` row in `pledged` for each non-zero stipend amount.
- Given a duplicate email in the batch or an existing pending invite for that email on this account, when validated, then the row is flagged "already invited" and skipped.
- Given invites are created, when the batch completes, then each intern receives an email with the code and a link `/join/<code>`.

**EMP-03. As an intern, I want to accept my employer's invite so that I get verified and show a "Verified <Company> intern" badge.**

Acceptance:

- Given a pending invite, when the intern opens `/join/<code>` and signs in (any email), then the invite becomes `accepted` with `internUserId` and `acceptedAt`, a `verifications` row of type `employer_invite` with status `verified` exists, `users.companyId` and `isInternVerified` are set, and the attached stipend (if any) has `internUserId` set.
- Given the intern's profile, listing requests, pond cards, and messages, when rendered to hosts and pond-mates, then they show "Verified <Company> intern" as a text label with a small check, not an emoji and not a pill in a different color from the rest of the UI.
- Given an expired or revoked code, when opened, then the page says the code is no longer valid and offers the offer-letter path.
- Given the intern signed up with a different email than the invite, when they enter the code manually on `/verify`, then it still works (code is the key, not the email) and the invite's `email` is stored on the verification's `metadata`.

**EMP-04. As a recruiter, I want to fund stipends into Lilypad so that interns can apply the money at checkout.**

Acceptance:

- Given `/employer/stipends`, when the recruiter selects pledged stipends and clicks "Fund", then they see the total and pay via a `stipend_funding` payment intent against the employer account's Stripe Customer (card or ACH in test mode).
- Given `payment_intent.succeeded`, when processed, then every selected stipend is `funded`, `remainingCents = amountCents`, `fundedAt` is set, and `fundingPaymentIntentId` points at the intent.
- Given funding fails, when processed, then the stipends stay `pledged` and the recruiter sees the failure message.
- Given a funded stipend with no allocations, when the recruiter cancels it, then it becomes `cancelled` and the money is refunded to the employer's payment method; given allocations exist, then cancel is disabled with an explanation.

**EMP-05. As an intern, I want my stipend applied at checkout so that I pay only the remainder.**

Acceptance:

- Given an intern with a `funded` or `partially_applied` stipend, when they reach checkout, then "Housing stipend from <Company>" appears as a negative line equal to `min(remainingCents, total due)`, respecting `restrictions.applies_to` (default: deposit, first month, recurring rent).
- Given the charge succeeds, when processed, then a `stipend_allocations` row exists with `amountCents`, `stipends.remainingCents` is reduced, and the status is `partially_applied` or `exhausted` when it reaches zero.
- Given the stipend covers the full amount, when checkout runs, then the tenant is still asked to save a card for future months and no Stripe charge for zero is attempted (the intent is marked `held` server-side with `chargedAmountCents = 0` and a note in `metadata`).
- Given a refund, when it is processed, then the stipend portion is reversed to the stipend first (PAY-07) and the host never learns the stipend existed.
- Given a recurring month, when charged, then the stipend is applied before the card in the same order.

**EMP-06. As a recruiter, I want an employer dashboard with aggregate placement status so that I know how many interns are housed without seeing anyone's private details.**

Acceptance:

- Given `/employer`, when it renders, then it shows counts for: invited, joined (invite accepted), searching (joined, no booking past `requested`), in a pond (accepted member of a pond in `forming`, `locked`, or `reserved`), request sent (`requested` or `accepted` booking), housed (`confirmed`, `active`), stay complete (`completed`), and stipend funded, applied, remaining in dollars.
- Given the dashboard queries, when inspected, then they return only integers and sums; no query selects listing, booking, address, or payment rows for individual interns.
- Given an employer member, when they query `bookings`, `listings`, `payment_intents`, `ponds`, or `matching_preferences` through Supabase, then RLS returns zero rows for other users' data (tested with a Vitest RLS suite using the anon key and an employer JWT).
- Given the invite list, when it renders, then it shows email, cohort, office, stipend, status, and accepted date, and no other columns.
- Given fewer than 5 interns in any status bucket, when the dashboard renders, then it still shows exact counts (there is no PII in a count) but never a name.

**EMP-07. As a recruiter, I want to add office locations so that interns' commute scoring and "distance to office" sorting use the real address.**

Acceptance:

- Given `/employer/offices`, when a recruiter adds an office with a name and address, then the address is geocoded and an `offices` row exists with `lat`, `lng`, `cityId` (nearest launch city or null).
- Given an invite references an office, when the intern accepts, then their `matching_preferences.officeId` and `companyId` are prefilled (editable).
- Given an intern with an office set, when they search, then "Distance to office" is available as a sort and each card shows straight-line distance in miles with one decimal.
- Given an office is deleted, when invites or preferences reference it, then those references become null (FK `set null`) and the recruiter is warned before deletion.

**EMP-08. As a recruiter, I want to revoke an invite so that a withdrawn offer does not become a verified intern.**

Acceptance:

- Given a `pending` invite, when revoked, then `status = revoked`, the code no longer works, and any `pledged` stipend attached becomes `cancelled`; a `funded` stipend with no allocations is refunded and `cancelled`.
- Given an `accepted` invite, when the recruiter clicks revoke, then the UI explains the intern is already verified and offers "Remove verification", which requires an admin; the request lands in the admin queue.
- Given a revoked invite, when the dashboard counts render, then it is excluded from "invited".

**EMP-09. As a recruiter, I want to export an aggregate report so that I can share placement progress internally.**

Acceptance:

- Given `/employer`, when "Export report" is clicked, then a CSV downloads with one row per cohort and one total row, columns equal to the dashboard counts plus stipend totals, and a generated-at timestamp.
- Given the CSV, when inspected, then it contains no email addresses, names, addresses, listing titles, or amounts tied to an individual.
- Given the export, when generated, then a structured log line records `employerAccountId` and `userId`.

**EMP-10. As a recruiter, I want to manage members of my employer account so that a colleague can help without sharing a login.**

Acceptance:

- Given an `owner`, when they invite a colleague by work email, then an `employer_members` row with the chosen role is created after the colleague's OTP sign-in.
- Given a `viewer`, when they open invite creation, stipend funding, or office editing, then the actions are hidden and the server actions return `{ ok: false, error: "forbidden" }`.
- Given the last `owner`, when they try to leave or demote themselves, then the action is blocked with an explanation.

### 5c. Differentiator 3: Group housing matching (ponds)

Scoring rule for v1 (`docs/matching.md` is canonical and its worked example is pinned by a test): hard constraints filter candidates (same city, date windows overlap after flex with a common window of at least the listing minimum stay, each member's share within their budget range, gender preferences compatible in both directions and compatible with the listing restriction, smoking compatible, enough bedrooms for private-only members); soft score 0 to 100 with weights dates 20, budget 15, commute 20, company 10, sleep 10, cleanliness 10, guests 10, smoking 5. Components that do not apply (no listing yet, no office) are dropped from the denominator. The function is pure, deterministic, and returns a per-component breakdown with plain-language labels; raw answers are never exposed.

**POND-01. As a tenant, I want to set my matching preferences so that suggestions fit my dates, budget, commute, and how I live.**

Acceptance:

- Given `/ponds/preferences`, when the form renders, then every field in `matching_preferences` is present with the defaults from the schema, grouped into "Stay", "Commute", and "Living".
- Given the form is submitted, when valid, then one `matching_preferences` row exists for the user (upsert), and the Zod schema is shared with the server action.
- Given `budgetMaxCents < budgetMinCents` or `checkOut <= checkIn`, when submitted, then field errors are shown and nothing is saved.
- Given `isDiscoverable = false`, when others load suggestions, then this user never appears, but they can still see suggestions and apply to ponds.
- Given a user with an accepted invite, when the form first loads, then company, office, check-in, and check-out are prefilled from the invite.

**POND-02. As a tenant, I want to see suggested pond-mates with an explainable match score so that I understand why someone is a fit.**

Acceptance:

- Given saved preferences, when `/ponds` loads, then up to 20 discoverable users who pass hard constraints are listed, sorted by score descending, each with first name, university, company badge if verified, introduction, score as "82 match", and up to three reasons such as "Same office", "Both early sleepers", "Budgets overlap at $1,100 to $1,400".
- Given two users whose date windows do not overlap after flex, when scoring runs, then the pair is excluded (not scored 0).
- Given the pure scoring function, when called twice with the same inputs, then it returns identical output; unit tests cover each hard constraint, each soft component, weight sums, and reason ordering.
- Given fewer than 3 candidates pass, when the page renders, then it shows "Not many people match yet" with the option to widen flex days or budget, not an empty grid.

**POND-03. As a tenant, I want to create a pond so that I can gather a group for a specific city and window.**

Acceptance:

- Given `/ponds/new`, when submitted with name, target size (2 to 6), dates, per-person budget range, gender preference, open or invite-only, and accepts-suggestions, then a `ponds` row with `status = forming`, `createdBy = me`, `expiresAt = now + 30 days` exists, a `pond_members` row with `role = lead`, `status = accepted` exists, and a `conversations` row with `pondId` and me as participant exists.
- Given dates outside the creator's own preferences by more than `dateFlexDays`, when submitted, then a warning is shown but creation is allowed.
- Given a pond, when it renders at `/ponds/[id]`, then it shows members (accepted first), open seats, dates, budget, status, and the actions valid for my role and the pond's status.

**POND-04. As a pond lead, I want to invite suggested people, and as a tenant I want to apply to open ponds, so that ponds fill with compatible members.**

Acceptance:

- Given a lead on a suggestion card, when they click "Invite to <pond>", then a `pond_members` row with `status = invited` and `matchScore` exists and the invitee gets an email and a dashboard item.
- Given an invitee, when they accept, then `status = accepted`, `joinedAt` set, they are added to the pond conversation, and a system message announces them; when they decline, `status = declined`.
- Given an open pond, when a tenant who passes hard constraints applies, then a row with `status = applied` exists; when the lead accepts, it becomes `accepted`; when the lead declines, `declined`.
- Given a pond at `targetSize` accepted members, when anyone else tries to apply or be invited, then the action is rejected with "This pond is full".
- Given a tenant who fails a hard constraint for a pond (for example gender preference), when they view it, then the apply action is hidden and the reason is stated in one line.
- Given a member who has blocked or been blocked by any accepted member, when they try to join, then the action is rejected without saying who blocked whom.

**POND-05. As a pond lead, I want to lock the pond so that membership is fixed before we commit to a listing.**

Acceptance:

- Given accepted members equal `targetSize`, when the lead clicks "Lock pond", then `status = locked`, `lockedAt` set, `isOpen = false`, all `invited` and `applied` rows become `declined`, and each member gets a prompt to confirm the share split.
- Given fewer members than `targetSize`, when the lead tries to lock, then the button is disabled and shows the count needed; the lead may instead reduce `targetSize` (minimum: current accepted count, at least 2) and then lock.
- Given a locked pond, when a non-lead tries any membership action other than leave, then it is rejected.

**POND-06. As a locked pond, we want to pick a listing that fits the whole group so that we can book it together.**

Acceptance:

- Given a locked pond, when the lead opens search from the pond page, then results are filtered to `allowsGroups = true`, dates covering the pond window, and `bedrooms >= targetSize` (or `bedsAvailable >= targetSize` if every member has `bedroomPreference = shared_ok`), with price shown per person (rent divided by `targetSize`, plus fee).
- Given the lead picks a listing, when confirmed, then `ponds.listingId` is set, the pond conversation shows a system message with the listing card, and each member gets a confirmation prompt with their proposed room and share.
- Given one member has not confirmed within 72 hours, when the deadline passes, then `listingId` is cleared and the chat gets a system message naming who did not respond.

**POND-07. As a pond lead, I want to send a group booking request so that the host evaluates us as one party.**

Acceptance:

- Given every member confirmed the pick, when the lead submits the request, then a `bookings` row with `pondId`, `tenantId = lead`, `status = requested` and one `booking_shares` row per accepted member exists, with `monthlyShareCents` summing exactly to `monthlyRentCents` and `depositShareCents` summing to `depositCents` (remainder cents assigned to the lead), and `ponds.status = reserved`.
- Given the host views the request, when it renders, then it shows member count, each member's first name, university, verification badges, share, and the pond's introduction, and accept or decline applies to all shares.
- Given the host declines, when processed, then the booking is `cancelled`, `ponds.listingId` is cleared, and the pond returns to `locked`.

**POND-08. As a pond member, I want to pay my own share so that nobody fronts money for the group.**

Acceptance:

- Given the host accepts, when each member opens their pay page, then their checkout shows their deposit share, first-month share, fee of 6% on their rent share, their own stipend applied, and total, and creates intents with `bookingShareId` set to their share.
- Given all shares' intents are `held`, when the last webhook is processed, then the booking is `confirmed` and the pond is `booked`.
- Given the pond page, when it renders during payment, then it shows which members have paid (without amounts) and the time remaining before `paymentDueAt`.
- Given one share unpaid at `paymentDueAt`, when the timeout job runs, then the booking is `cancelled`, every held share is refunded in full including fee, the pond returns to `locked`, and a system message names the unpaid member.

**POND-09. As a pond member, I want to leave a forming pond so that I am not stuck if my plans change.**

Acceptance:

- Given a `forming` pond, when a member leaves, then `status = left`, `leftAt` set, they are removed from the conversation, a system message is posted, and the seat reopens.
- Given the lead leaves a forming pond with other accepted members, when the action runs, then the longest-standing accepted member becomes `lead`; given no other members, the pond is `dissolved`.

**POND-10. As a pond, we want a drop-out after lock handled so that the group can recover without starting over.**

Acceptance:

- Given a `locked` pond, when a member leaves, then the pond returns to `forming` with `isOpen` restored to its pre-lock value, `lockedAt` cleared, the share split is reset to equal, and the lead is notified with a suggestion list ranked for the current group.
- Given a `reserved` pond (request sent or accepted, not all paid), when a member leaves, then their unpaid share is removed, the remaining members are asked within 72 hours to either accept redistributed shares or to add a replacement who passes hard constraints; if neither happens the booking is `cancelled` and paid shares refunded in full.
- Given a `booked` pond, when a member wants out, then the cancellation policy in PAY-07 applies to their share alone; remaining members are offered the redistributed share for future months (the host must accept the change), else the group booking proceeds to host cancellation with full refund to all.
- Given each of the three stages, when the matching unit tests run, then there is a test for the state transition and a test that shares always sum to the booking total after redistribution.

**POND-11. As a pond member, I want a group chat so that we can coordinate rooms, move-in, and questions for the host.**

Acceptance:

- Given a pond, when it is created, then a conversation with `pondId` exists and every accepted member is a participant; invited and applied users are not.
- Given a message is sent, when delivered, then every accepted member receives it over Realtime, and users who have left or been removed receive nothing new.
- Given the pond has picked a listing, when the lead clicks "Message host", then a separate conversation with the host is created with the lead as participant and the listing attached; it is not the pond chat.
- Given a member blocks another member, when the block is created, then the blocker leaves the pond automatically with a system message, since a pond cannot function with a block inside it.

**POND-12. As a tenant, I want my lifestyle answers kept private so that only match results are shared, not my raw preferences.**

Acceptance:

- Given `matching_preferences`, when RLS is tested with another user's JWT, then zero rows are returned for any user other than self, including pond-mates and employers.
- Given the suggestion and pond member cards, when rendered, then they show first name, university, company badge, introduction, score, and reasons; they never show sleep schedule, cleanliness, guests, smoking, gender, or budget numbers as raw values (reasons may say "Both early sleepers" but never "Cleanliness 4/5").
- Given the scoring function, when it runs server-side, then it reads preferences through `db/` (service role) and returns only scores and reason labels to the client.
- Given a user deletes their account, when the cascade runs, then their preferences row is deleted.

### 5d. Parity features (SubLeaps)

**PAR-01. As a visitor, I want to sign up and verify with my .edu email by OTP so that everyone on Lilypad is a real student or verified intern.**

Acceptance:

- Given `/sign-up`, when an email is entered, then a 6-digit OTP is sent and no password field exists anywhere in the product.
- Given a `.edu` email matching `universities.emailDomains`, when the OTP is confirmed, then `isEduVerified = true` and `universityId` is set within the same request.
- Given a `.edu` email on an unknown domain, when confirmed, then `isEduVerified = true` with `universityId = null` and the user can pick their university from a list.
- Given a non-`.edu` email, when confirmed, then the user is routed to `/verify` and can browse but cannot message, save, book, or list until verified.
- Given an OTP older than 10 minutes or entered wrong 5 times, when submitted, then it is rejected and a new code can be requested.
- Given a deactivated user (`deactivatedAt` set), when they sign in, then they see a reactivation prompt and nothing else.

**PAR-02. As a host, I want to create a listing with every relevant field so that tenants can decide without asking basic questions.**

Acceptance:

- Given the listing form, when it renders, then it contains: title, description, address (line 1, line 2, city, state, postal code), room type (`entire_place`, `private_room`, `shared_room`), bedrooms, bathrooms (half steps), beds available, max occupants (guest capacity), furnished, square feet, monthly price, original price, deposit, utilities included, utilities estimate, available from, available to, minimum stay days, term tags (multi-select from a fixed list: Summer 2027, Fall 2027, Winter 2028, Spring 2028, plus the current and next academic year generated at build time), gender restriction, house rules, pets allowed, smoking allowed, allows groups, lease-allows-sublet attestation, amenities, and photos.
- Given `originalPriceCents > priceCents`, when the listing is saved, then the card, detail page, and map pin show "Save N%" using `discountPercent` from `lib/format.ts`; given it is equal or lower or null, no badge is shown.
- Given fewer than 3 photos, when the host tries to publish, then publishing is blocked with "Add at least 3 photos"; drafts can be saved at any completeness.
- Given a title in all caps or containing a dollar amount, when saved, then validation rejects it with a specific message (the competitor review notes low data quality from loose validation).
- Given a published listing, when the host edits price or dates while a `requested` booking exists, then the booking's snapshot is unchanged and the host is warned.
- Given a listing, when the host clicks pause, then `status = paused`, it disappears from search and city pages within one revalidation, and the detail page shows "This listing is paused" to non-hosts.
- Given a listing with no booking past `requested`, when the host deletes it, then the row and photos are removed; otherwise the delete action offers archive instead.

**PAR-03. As a tenant, I want to search with list and map views and precise filters so that I find places that fit without scrolling through everything.**

Acceptance:

- Given `/search`, when it loads, then a list (24 per page, "N places" count, pagination) and a map are visible side by side at 1024px and wider, and a "List / Map" toggle appears below that.
- Given the filter bar, when opened, then it offers: where (city, zip, or address with typeahead and "Use my location"), radius (1, 5, 10, 25, 50 miles), dates, price range (two inputs and a slider), room type, bedrooms, bathrooms, amenities, gender restriction, term, guests (max occupants at least N), furnished, pets, allows groups.
- Given any filter change, when applied, then the URL `searchParams` update, the list and map refetch together, and the browser back button restores the prior filters.
- Given the sort control, when opened, then it offers: recommended, price low to high, price high to low, newest, biggest discount, and (when the user has an office) distance to office; the chosen sort is in the URL.
- Given dates are set, when results are computed, then listings with any `listing_availability` row in `blocked` or `booked` overlapping the dates, or `availableFrom`/`availableTo` not covering them, or stay shorter than `minStayDays`, are excluded.
- Given a gender-restricted listing, when a user whose `gender` conflicts with the restriction searches, then the listing still appears with the restriction shown, and the request action explains the restriction; filtering by gender restriction is explicit, never inferred from the user's gender.
- Given the search server function, when unit tested, then date overlap, radius, and price filters each have tests, and the query uses `"use cache"` for public reads.

**PAR-04. As a tenant, I want map pins with prices and clusters so that I can see where the affordable places are.**

Acceptance:

- Given the map, when listings load, then each listing is a pin labelled with its monthly price in dollars (no cents), placed at `publicLat`/`publicLng`, never the exact point.
- Given more than one listing within a pixel radius at the current zoom, when rendered, then they cluster into one pin with the count and "from $N" using the lowest price in the cluster; clicking a cluster zooms in.
- Given the map viewport changes, when the move ends, then "N listings in view" updates and the list filters to the viewport when "Search as I move the map" is on (default on).
- Given a pin is hovered or its card is hovered, when the hover begins, then the pin and card highlight each other using `lotus` for the pin and a `pad-mist` card background, with transitions on transform and opacity only.
- Given a listing with a discount, when its pin renders, then the pin shows "Save N%" on hover.
- Given a keyboard user, when they tab through results, then focusing a card highlights its pin and pins are reachable by tab with Enter opening the listing.
- Given pan and zoom, when measured with the Chrome performance panel on a 2019 laptop, then frames stay at 60 fps with 200 pins.

**PAR-05. As a visitor, I want city pages for the seven launch cities and university pages so that I can start from where I will be.**

Acceptance:

- Given `/cities/[slug]` for each of the seven launch cities, when it renders, then it shows a breadcrumb, a hero with the city name and a full-bleed photo with `HeroReveal`, two actions ("Find a place in <City>", "List your place"), a stats line using real counts from the database (active listings, verified hosts, universities nearby) that is omitted entirely when a count is zero, up to 8 listing cards, an empty state when there are none, a "Why sublet in <City>" section, a "How Lilypad works" section explained in prose with photography (no icon trio), 3 to 4 FAQ entries, and links to the other launch cities and universities in that city.
- Given `/universities/[slug]`, when it renders, then it shows the same structure with the university name, its city, and listings sorted by distance to campus.
- Given `/cities` and `/universities` index pages, when they render, then they list every launch city and seeded university with a photo tile.
- Given these pages, when built, then they are statically cached with `"use cache"` and `cacheLife("hours")`, and have unique `title`, `description`, and Open Graph image per page.
- Given a non-existent slug, when requested, then `not-found.tsx` renders with status 404.

**PAR-06. As a tenant or host, I want in-app messaging with realtime delivery, block, and report so that there is a record and a way out.**

Acceptance:

- Given `/inbox`, when it renders, then it lists conversations with the other party's name and avatar, listing or pond title, last message preview, timestamp, and unread marker, sorted by `lastMessageAt`.
- Given a thread is open in two browsers, when one sends a message, then the other shows it within 2 seconds without reload (Playwright test with two contexts).
- Given a message is sent, when inserted, then the server action validates length (1 to 4000 chars) and participant membership; attachments are limited to 5 files, 10 MB each, image or PDF.
- Given "Block" in the thread header, when confirmed, then a `user_blocks` row exists, the thread disappears from the blocker's inbox, the blocked user's sends return `{ ok: false, error: "You cannot message this user" }`, and neither can see the other's listings or pond applications.
- Given "Report" in the thread header, when submitted with a reason and details, then a `reports` row with `reportedUserId` exists and appears in the admin queue.
- Given an unread message while the user is elsewhere, when 10 minutes pass without it being read, then one email notification is sent (no more than one per thread per hour).

**PAR-07. As a tenant, I want to save listings so that I can compare a shortlist.**

Acceptance:

- Given a listing card or detail page, when a verified user clicks "Save", then a `saved_listings` row exists and the label changes to "Saved" without a page reload (optimistic, reverted on failure).
- Given `/saved`, when it renders, then it lists saved listings newest first with availability and price, and marks any that have since been paused, booked, or archived.
- Given a signed-out visitor, when they click "Save", then they are sent to sign-in and returned to the listing afterward, where the save is completed.

**PAR-08. As a user, I want a profile so that hosts, tenants, and pond-mates can see who I am.**

Acceptance:

- Given `/settings/profile`, when it renders, then the user can edit full name, username (letters, numbers, underscores, 3 to 30 chars, unique), photo (to `avatars/<userId>/`), bio (up to 500 chars), phone, and gender; email changes go through OTP.
- Given `/u/[username]`, when viewed by a signed-in verified user, then it shows name, photo, university, company badge, verification flags, member-since month, published reviews about them, and, if they are a host, their active listings. Signed-out visitors see a sign-in prompt.
- Given the profile page, when it renders, then it includes "Report this profile" that creates a `reports` row.
- Given `/settings/account`, when the user clicks "Delete account", then a confirmation step runs; if they have a booking in `confirmed`, `active`, or `disputed`, deletion is blocked with the reason; otherwise `deactivatedAt` is set immediately and the auth user and cascading rows are deleted after 30 days by a job.

**PAR-09. As a host, I want a dashboard so that I can manage listings, requests, stays, and payouts in one place.**

Acceptance:

- Given `/host`, when it renders, then it shows: listings with status and view count, pending requests with a 48 hour response countdown, upcoming and active stays, payouts summary (scheduled, paid this month), and a Stripe onboarding prompt when needed.
- Given a request, when the host clicks accept or decline, then the booking status changes, the tenant is notified, and the request leaves the pending list.
- Given a host with no listings, when the page renders, then the empty state is a single sentence and a "List your place" action, not an illustration.

**PAR-10. As a tenant, I want a dashboard so that I can track my requests, bookings, payments, pond, and stipend.**

Acceptance:

- Given `/dashboard`, when it renders, then it shows: current and upcoming bookings with status and next action (pay, confirm move-in, review), pending requests, my pond with its status, stipend balance if any, saved listings count, and verification status with a path to finish verification.
- Given an `active` booking inside the 48 hour window, when the page renders, then the "Confirm you moved in" action appears at the top.
- Given a `failed` rent payment, when the page renders, then a banner with "Update card" appears above everything else.

**PAR-11. As a visitor, I want a sublease guide and safety, privacy, and terms pages so that I know how this works and what the rules are.**

Acceptance:

- Given `/guide`, when it renders, then it covers what subletting is, whether your lease allows it, how to price, what to photograph, how payment protection works, the move-in checklist, and the cancellation table, written in plain second-person prose with real photography.
- Given `/safety`, when it renders, then it covers how verification works, what Lilypad holds and when it releases, red flags, meeting and touring, and what to do if something is wrong, with a link to report.
- Given `/privacy` and `/terms`, when they render, then they are versioned (date at the top), include the fair-housing statement, the payment protection section (PAY-14), the cancellation table, and the dispute process; both are static with `"use cache"`.
- Given `/contact`, when it renders, then it has a form (name, email, topic, message) that sends via Resend to support and creates a `reports` row when the topic is "Report a problem"; the footer links to Discord and Instagram only if the URLs are set in env.

**PAR-12. As a user, I want to report a listing or a profile so that bad actors are reviewed.**

Acceptance:

- Given "Report this listing" on a listing page, when submitted with a reason (scam, wrong address, discriminatory, duplicate, other) and details, then a `reports` row with `listingId` exists, status `open`.
- Given a report is submitted, when the action completes, then the reporter sees "Thanks, we will review this" inline and cannot submit the same report twice (same reporter, same target, within 24 hours).
- Given a listing with 3 or more open reports, when the count is reached, then it is set to `pending_review` automatically and the host is notified.

**PAR-13. As a tenant, I want the address masked until my booking is accepted so that hosts are not doxxed and listings cannot be approached off-platform.**

Acceptance:

- Given a listing page viewed by anyone who is not the host, an admin, or a party to an `accepted` or later booking, when it renders, then `addressLine1`, `addressLine2`, `lat`, and `lng` are not in the HTML or any client payload; only `neighborhood`, `city`, `state`, and jittered coordinates are.
- Given `listings_public`, when queried through Supabase, then the view excludes the private columns, and a Vitest RLS test proves a tenant JWT cannot read them from the base table.
- Given the booking becomes `accepted`, when the tenant reloads the booking page, then the full address and an exact map pin are shown with "Address unlocked".
- Given the map, when pins render, then the jitter is deterministic per listing (seeded by listing id) so the pin does not move between loads.

**PAR-14. As a visitor, I want a homepage that shows real listings and explains the product so that I trust it in the first ten seconds.**

Acceptance:

- Given `/`, when it renders, then it has the hero with `HeroReveal`, a one-line value statement ("Your summer place, verified and protected." or similar specific copy), the search bar (where, when, who), six featured listings from the database (seeded `featured`), a prose explanation of payment protection, employers, and ponds with photography, a university strip using only universities that exist in the database, and the footer.
- Given the homepage, when measured with Lighthouse on a throttled mobile profile, then LCP is under 2.5 s and CLS under 0.1.
- Given `prefers-reduced-motion: reduce`, when the page loads, then every reveal is instant or an opacity fade and Lenis is disabled.

### 5e. Admin

**ADM-01. As an admin, I want a verification review queue so that offer letters and new companies are checked by a person.**

Acceptance:

- Given `/admin/verifications`, when it renders, then `verifications` rows with `status = pending` are listed oldest first with type, user, submitted time, and a document viewer for the private file (signed URL, 10 minute expiry).
- Given an offer letter, when the admin approves, then they must pick a company (or create one with name and domains) and set `startDate` and `endDate`; the row becomes `verified`, `reviewedBy` and `reviewedAt` are set, and the user's `companyId`, `isInternVerified` are set.
- Given a rejection, when submitted, then `rejectionReason` is required and the user is emailed with it and the option to resubmit.
- Given a verification older than 72 hours, when the queue renders, then it is flagged as overdue.

**ADM-02. As an admin, I want a dispute queue so that disputes and overdue payments are resolved within our SLA.**

Acceptance:

- Given `/admin/disputes`, when it renders, then disputes in `open` and `under_review` are listed with age, booking, parties, reason, and assignee, plus a tab for bookings with a second-retry rent failure.
- Given an admin clicks "Take", when processed, then `assignedAdminId` is set and `status = under_review`.
- Given a resolution, when submitted, then PAY-09 applies.
- Given a dispute older than 5 days without resolution, when the queue renders, then it is flagged.

**ADM-03. As an admin, I want listing moderation so that first listings and reported listings are checked before or while they are live.**

Acceptance:

- Given `/admin/listings`, when it renders, then listings in `pending_review` are listed with the full address, photos, and host verification state, plus a search across all listings by title, host, or city.
- Given an approve action, when submitted, then `status = active`, `publishedAt` is set, and the host is emailed.
- Given a "request changes" action, when submitted with a note, then the listing returns to `draft` with the note shown to the host at the top of the edit form.
- Given any listing, when an admin pauses or archives it, then the host is emailed with the reason, and the action is logged with the admin's id.

**ADM-04. As an admin, I want a reports queue so that reports against listings and users are handled consistently.**

Acceptance:

- Given `/admin/reports`, when it renders, then reports in `open` and `reviewing` are grouped by target with the count of reports per target.
- Given an action (dismiss, warn user, pause listing, suspend user), when submitted, then `status = actioned` or `dismissed`, `resolvedBy` and `resolvedAt` are set, and the effect (email, listing status, `deactivatedAt`) is applied.
- Given a suspended user, when they sign in, then they see a message with the contact address and nothing else.

---

## 6. Data model overview

All tables are defined with Drizzle in `db/schema/` and exported from `db/schema/index.ts`. RLS lives in `db/migrations/0001_rls_and_triggers.sql` and storage policies in `0002_storage_buckets.sql`. Every table has RLS enabled; money tables have no client write policy at all.

**Places (`db/schema/places.ts`).** `cities` are the launch cities with coordinates, default zoom, hero image, and `isLaunchCity`; they drive `/cities/[slug]` and search defaults. `universities` carry `emailDomains` used by the `.edu` verification step, a city link, and campus coordinates for the university pages and distance sorting. Both are publicly readable and admin-writable.

**Users and verification (`db/schema/users.ts`).** `users` mirrors `auth.users` one-to-one (created by trigger) and carries profile fields, role, university, company, cached verification flags, and the Stripe Customer and Connect ids. The flags and role are protected by a trigger against client updates. `verifications` holds one row per attempt by type (`edu_email`, `offer_letter`, `employer_invite`, `identity`) with reviewer, dates, and a private document path.

**Companies and employers (`db/schema/companies.ts`).** `companies` are public entities with email domains; `offices` are geocoded locations used for commute scoring; `employer_accounts` are the B2B accounts with billing and default stipend; `employer_members` map users to accounts with a role; `intern_invites` carry the code, cohort, office, dates, and stipend amount; `stipends` are employer money attached to one intern with a remaining balance; `stipend_allocations` is the ledger of stipend money applied to specific payment intents (and reversed on refund).

**Listings (`db/schema/listings.ts`).** `listings` hold everything a host enters plus the private address and exact coordinates alongside `publicLat`/`publicLng`; the `listings_public` view is what clients read. `listing_photos` live in the `listing-photos` bucket with sort order and cover flag. `amenities` is a fixed catalog joined through `listing_amenities`. `listing_availability` stores blocked and booked ranges linked to bookings. `saved_listings` is the tenant shortlist.

**Messaging (`db/schema/messaging.ts`).** `conversations` are threads tied to a listing, a pond, or both; `conversation_participants` carry read state, mute, and archive per user; `messages` carry the body, attachments, and the `isSystem` flag for lifecycle events. Delivery is Realtime on `messages`, limited by RLS to participants.

**Bookings (`db/schema/bookings.ts`).** `bookings` is one stay with a money snapshot (`monthlyRentCents`, `depositCents`, `platformFeeBps`) and the lifecycle timestamps (`paymentDueAt`, `moveInConfirmedAt`, `autoReleaseAt`, `cancelledAt`, `completedAt`). `booking_shares` splits a booking per payer: exactly one for solo, one per pond member for groups, with monthly and deposit share amounts and a room label.

**Payments (`db/schema/payments.ts`).** `payment_intents` is one row per Stripe charge, pointing at a booking share, with base, fee, stipend, charged, host, and refunded amounts, the deterministic idempotency key, Stripe ids, and lifecycle timestamps. `payouts` is one Stripe Transfer to a host's Connect account per released intent. `webhook_events` records every Stripe event by id (insert first, skip on conflict). `disputes` holds the case, evidence paths, assignee, and the resolution amounts.

**Ponds and matching (`db/schema/ponds.ts`).** `ponds` are groups with a target size, window, per-person budget, gender preference, open flag, the picked listing, and the lifecycle timestamps. `pond_members` map users to ponds with role, status, match score at join time, and the agreed share. `matching_preferences` is one row per user with the stay, commute, and lifestyle answers that feed the scoring engine; it is readable only by its owner and the server.

**Trust (`db/schema/trust.ts`).** `reviews` are per booking per author with a rating, body, and delayed `publishedAt`. `reports` target a listing or a user with a reason and resolution fields. `user_blocks` is a directed pair used by messaging, search, and pond RLS helpers.

### Status enums (`db/schema/enums.ts`)

| Enum                   | Value                                            | Meaning                                                                        |
| ---------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------ |
| `user_role`            | `tenant`                                         | Default. Can search, message, book, join ponds.                                |
|                        | `host`                                           | Has published a listing. Keeps tenant abilities.                               |
|                        | `employer_admin`                                 | Member of at least one employer account.                                       |
|                        | `admin`                                          | Lilypad staff. Set only via DB or seed.                                        |
| `verification_type`    | `edu_email`                                      | `.edu` OTP, auto-verified by domain.                                           |
|                        | `offer_letter`                                   | Uploaded document, admin-reviewed.                                             |
|                        | `employer_invite`                                | Invite code redeemed, auto-verified.                                           |
|                        | `identity`                                       | Reserved for later. Not used in v1.                                            |
| `verification_status`  | `pending`                                        | Awaiting admin review.                                                         |
|                        | `verified`                                       | Approved; cached flag set on `users`.                                          |
|                        | `rejected`                                       | Declined with `rejectionReason`.                                               |
|                        | `expired`                                        | Past `expiresAt` (for example an internship that ended).                       |
| `listing_status`       | `draft`                                          | Being edited; visible to host only.                                            |
|                        | `pending_review`                                 | First listing or reported listing awaiting admin.                              |
|                        | `active`                                         | Live in search and on city pages.                                              |
|                        | `paused`                                         | Hidden by host; detail page shows paused state.                                |
|                        | `booked`                                         | No beds remain for the whole window; hidden from search.                       |
|                        | `archived`                                       | Hidden permanently; kept for booking history.                                  |
| `availability_status`  | `available`                                      | Explicit open range (rarely used; absence of rows means available).            |
|                        | `blocked`                                        | Host-blocked or soft-held by an `accepted` booking.                            |
|                        | `booked`                                         | Held by a `confirmed` or later booking.                                        |
| `booking_status`       | `requested`                                      | Tenant or pond sent a request; host has 48 h.                                  |
|                        | `accepted`                                       | Host accepted; address unlocked; `paymentDueAt` set.                           |
|                        | `awaiting_payment`                               | Tenant (or members) on the pay page; intents may be pending.                   |
|                        | `confirmed`                                      | All deposit and first-month intents are `held`.                                |
|                        | `active`                                         | Check-in day reached; move-in confirmation window running or passed.           |
|                        | `completed`                                      | Check-out reached; reviews open.                                               |
|                        | `cancelled`                                      | Ended before completion by tenant, host, timeout, or admin.                    |
|                        | `disputed`                                       | A dispute is `open` or `under_review`; releases paused.                        |
| `payment_kind`         | `deposit`                                        | Refundable deposit, no fee.                                                    |
|                        | `first_month`                                    | First rent period plus 6% fee, charged at acceptance.                          |
|                        | `recurring_rent`                                 | Each later period plus fee, charged 3 days before the period.                  |
|                        | `stipend_funding`                                | Employer paying stipends into the platform.                                    |
| `payment_status`       | `pending`                                        | Row created; Stripe intent may not exist yet.                                  |
|                        | `authorized`                                     | Card authorized or processing; not yet captured.                               |
|                        | `held`                                           | Captured and held by the platform.                                             |
|                        | `released`                                       | Transferred (or scheduled for transfer) to the host.                           |
|                        | `refunded`                                       | Fully refunded to the payer.                                                   |
|                        | `partially_refunded`                             | Some of `chargedAmountCents` refunded; see `refundedCents`.                    |
|                        | `disputed`                                       | A card chargeback or an internal dispute is attached.                          |
|                        | `failed`                                         | Charge failed; see `failureCode`; retries may follow.                          |
|                        | `cancelled`                                      | Never charged (booking cancelled before the charge).                           |
| `payout_status`        | `scheduled`                                      | Release happened; transfer not yet attempted (for example host not onboarded). |
|                        | `processing`                                     | Stripe Transfer created.                                                       |
|                        | `paid`                                           | Transfer completed.                                                            |
|                        | `failed`                                         | Transfer failed; admin can retry.                                              |
|                        | `reversed`                                       | Transfer reversed after a dispute or chargeback.                               |
| `dispute_status`       | `open`                                           | Filed; other party may respond for 72 h.                                       |
|                        | `under_review`                                   | An admin took it.                                                              |
|                        | `resolved_tenant`                                | Refund to tenant.                                                              |
|                        | `resolved_host`                                  | Release to host.                                                               |
|                        | `resolved_split`                                 | Both, summing to the disputed amount.                                          |
|                        | `withdrawn`                                      | Opener withdrew before resolution.                                             |
| `pond_status`          | `forming`                                        | Accepting members.                                                             |
|                        | `locked`                                         | Membership fixed; picking a listing.                                           |
|                        | `reserved`                                       | Booking request sent or accepted; shares being paid.                           |
|                        | `booked`                                         | All shares held; booking confirmed.                                            |
|                        | `dissolved`                                      | Expired or abandoned.                                                          |
| `pond_member_status`   | `invited`                                        | Lead invited; awaiting the person.                                             |
|                        | `applied`                                        | Person applied; awaiting the lead.                                             |
|                        | `accepted`                                       | Member.                                                                        |
|                        | `declined`                                       | Either side said no, or lock cleared the queue.                                |
|                        | `left`                                           | Member left voluntarily.                                                       |
|                        | `removed`                                        | Lead or admin removed them.                                                    |
| `pond_member_role`     | `lead`                                           | Creator or successor; can invite, accept, lock, pick, request.                 |
|                        | `member`                                         | Everyone else.                                                                 |
| `invite_status`        | `pending`                                        | Sent, not yet redeemed.                                                        |
|                        | `accepted`                                       | Redeemed; intern verified.                                                     |
|                        | `revoked`                                        | Recruiter withdrew it.                                                         |
|                        | `expired`                                        | Past `expiresAt`.                                                              |
| `employer_member_role` | `owner`                                          | Billing and member management.                                                 |
|                        | `admin`                                          | Invites, offices, stipends.                                                    |
|                        | `viewer`                                         | Dashboard and export only.                                                     |
| `stipend_status`       | `pledged`                                        | Created with an invite; not yet funded.                                        |
|                        | `funded`                                         | Money received; `remainingCents = amountCents`.                                |
|                        | `partially_applied`                              | Some applied to charges.                                                       |
|                        | `exhausted`                                      | `remainingCents = 0`.                                                          |
|                        | `refunded`                                       | Unused balance returned to employer.                                           |
|                        | `cancelled`                                      | Withdrawn before any allocation.                                               |
| `review_kind`          | `tenant_reviews_host`                            | Shown on listing and host profile.                                             |
|                        | `host_reviews_tenant`                            | Shown to hosts evaluating the tenant.                                          |
| `report_status`        | `open`                                           | New.                                                                           |
|                        | `reviewing`                                      | Admin looking.                                                                 |
|                        | `actioned`                                       | Something was done (warn, pause, suspend).                                     |
|                        | `dismissed`                                      | No action.                                                                     |
| `webhook_status`       | `received`                                       | Inserted, not yet processed.                                                   |
|                        | `processed`                                      | Handler finished.                                                              |
|                        | `failed`                                         | Handler threw; `error` set; safe to replay.                                    |
|                        | `skipped`                                        | Duplicate or unhandled event type.                                             |
| `gender`               | `woman`, `man`, `nonbinary`, `prefer_not_to_say` | User's own answer; optional.                                                   |
| `gender_restriction`   | `any`, `women_only`, `men_only`                  | Listing restriction and pond preference.                                       |
| `room_type`            | `entire_place`, `private_room`, `shared_room`    | What the tenant gets.                                                          |
| `sleep_schedule`       | `early`, `flexible`, `late`                      | Matching preference.                                                           |
| `smoking_preference`   | `never`, `outside_only`, `ok`                    | Matching preference.                                                           |
| `commute_mode`         | `walk`, `bike`, `transit`, `drive`               | Used to convert distance to minutes.                                           |
| `bedroom_preference`   | `private_only`, `shared_ok`                      | Whether a shared bedroom is acceptable.                                        |

---

## 7. Non-functional requirements

### Performance

| Surface                      | Budget                                                                                                                     | How it is measured                                                |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Homepage, city pages, search | LCP under 2.5 s, CLS under 0.1, INP under 200 ms on Lighthouse mobile (throttled)                                          | CI Lighthouse run on preview deploys; fail the check at LCP 3.0 s |
| Listing detail               | LCP under 2.5 s; cover photo is the LCP element and uses `priority`                                                        | Same                                                              |
| Map                          | 60 fps during pan and zoom with 200 pins; cluster recompute under 16 ms                                                    | Manual Chrome performance trace recorded in the PR                |
| Search refetch               | Under 600 ms server time at p95 for a city query with filters                                                              | Structured log timing on the search server function               |
| Realtime messages            | Delivered within 2 s                                                                                                       | Playwright two-context test                                       |
| Bundle                       | No client component imports `db/`, Stripe server SDK, or `server-only` modules; search page client JS under 250 KB gzipped | `pnpm build` output checked in review                             |

Rules: animate only `transform`, `opacity`, and `clip-path`. Reserve space for images (`width`/`height` or aspect ratio) so nothing shifts. Public reads use `"use cache"` with `cacheLife`; per-user reads are inside `<Suspense>`. Images go through `next/image` with `sizes`.

### Accessibility

- WCAG 2.2 AA. Text contrast at least 4.5:1 (3:1 for 24px+ or 19px bold). Verified pairs are listed in CLAUDE.md; `lotus-deep` on `petal` only at large sizes.
- Every interactive element is keyboard reachable in a sensible order with a visible focus ring (`ring` token), including map pins, carousel controls, date pickers, and filter chips.
- All form fields have labels; errors are announced with `aria-live` and linked with `aria-describedby`.
- Modals and sheets trap focus, close on Escape, and return focus (Radix primitives).
- `prefers-reduced-motion: reduce`: every motion primitive renders an instant reveal or opacity fade; Lenis is not mounted; View Transitions fall back to a plain navigation. The Playwright `chromium-reduced-motion` project runs every e2e spec.
- Images have meaningful alt text; decorative images have empty alt. No information is conveyed by color alone (status always has a text label).
- Zoom to 200% and 360px wide layouts work without horizontal scroll.

### Security

- RLS on every table. Money tables (`bookings`, `booking_shares`, `payment_intents`, `payouts`, `stipends`, `stipend_allocations`, `webhook_events`) have select policies for parties and admins and no client insert, update, or delete.
- Money state changes only inside `lib/payments/` from webhook handlers, cron routes, or admin server actions. A status string from a client is never written to a money table.
- Stripe webhooks verify the signature, insert into `webhook_events` first, and skip on conflict. Handlers are idempotent and safe to replay from the admin UI.
- Every Stripe create call carries an idempotency key derived from our ids, never a random value.
- Server actions re-check ownership and role on every call; ids from the client are never trusted for authorization.
- Secrets live in `getServerEnv()`; the client only sees `NEXT_PUBLIC_*` through `getPublicEnv()`. CI fails if a server env name appears in a client bundle.
- Uploaded files go to private buckets (`verification-docs`, `dispute-evidence`, `message-attachments`) with owner-scoped policies; the only public bucket is `listing-photos` and `avatars`.
- Rate limits: OTP requests (5 per email per hour), messages (60 per user per minute), report submissions (10 per day), invite batches (5 per account per hour).
- Protected routes are redirected in `proxy.ts`; admin routes additionally check `role = admin` server-side on every request.

### Privacy

- Address masking as in PAR-13; the exact coordinates never reach the client before acceptance.
- Employers see aggregates only (EMP-06); the dashboard queries are reviewed for any per-user selection.
- Lifestyle answers are private to the owner and the server (POND-12).
- Hosts never see a tenant's stipend source, employer, or fee breakdown; tenants never see host payout details.
- Account deletion sets `deactivatedAt` immediately and hard-deletes after 30 days unless a booking is live.
- Emails only contain what the recipient is allowed to see in the product.

### Testing

- Every pure function in `lib/**` has Vitest coverage: fee math (including rounding at every boundary), proration, state transitions, date overlap, radius, scoring, share redistribution.
- Every story in section 5 maps to at least one test; stories with UI have a Playwright spec in `tests/e2e/` named after the flow (`booking-pay.spec.ts`, `pond-lock.spec.ts`).
- An RLS suite runs against a local Supabase with anon, tenant, host, employer, and admin JWTs and asserts row visibility for every table.
- Webhook handlers are tested with recorded Stripe fixtures, including duplicates and out-of-order delivery.
- `pnpm check` (lint, typecheck, unit) runs pre-commit; e2e runs in CI on every PR.

### Observability

- Server logs are structured JSON with a `scope` prefix (`[payments]`, `[matching]`, `[auth]`) and ids (`userId`, `bookingId`, `paymentIntentId`, `pondId`, `employerAccountId`, `requestId`).
- Every webhook and cron run logs start, end, duration, and counts.
- Server action failures log the Zod issues or the error with ids but never a card number, document contents, or message body.
- Vercel request logs and Supabase logs are the v1 sinks; a `requestId` header is set in `proxy.ts` and carried through.

---

## 8. Launch cities, universities, and seed data

### Launch cities (`cities.isLaunchCity = true`)

| Slug               | Name                 | Neighborhood focus     | Why                                                                 |
| ------------------ | -------------------- | ---------------------- | ------------------------------------------------------------------- |
| `los-angeles`      | Los Angeles, CA      | Westwood               | UCLA supply, LA tech and entertainment interns; largest seed weight |
| `san-francisco`    | San Francisco, CA    | SoMa, Mission          | Tech interns, high rents, strong sublet demand                      |
| `san-jose`         | San Jose, CA         | Downtown, SJSU         | South Bay employers, SJSU and Santa Clara supply                    |
| `berkeley`         | Berkeley, CA         | Southside, Downtown    | UC Berkeley supply, East Bay interns                                |
| `new-york`         | New York, NY         | Manhattan, Brooklyn    | Finance and tech interns, NYU and Columbia supply                   |
| `chicago`          | Chicago, IL          | Hyde Park, River North | UChicago and Northwestern supply, Loop employers                    |
| `champaign-urbana` | Champaign-Urbana, IL | Campustown             | UIUC supply, summer research and local employers                    |

### Universities (seeded; `emailDomains` drive `.edu` verification)

UCLA, USC, UC Berkeley, Stanford, San Jose State, Santa Clara, UC San Diego, UC Santa Barbara, NYU, Columbia, University of Chicago, Northwestern, UIUC. Each has a slug, short name, email domains (including `g.` and student subdomains where they exist), city link, and campus coordinates. More universities can be added by admins without a deploy.

### Seed data expectations (`db/seed/`, `pnpm db:seed`)

- Deterministic: the same seed produces the same ids and values every run (fixed UUID namespace, fixed dates relative to a constant anchor date, not `now()`).
- About 40 listings across the seven cities, weighted toward Westwood (at least 12), with a realistic mix: entire places and private rooms, 1 to 4 bedrooms, 20 to 40% with an original price higher than the sublet price, a few `women_only`, most `allowsGroups`, 3 to 6 photos each from `lib/images.ts`, all with `status = active` and dates covering summer 2027. Six are `featured` for the homepage.
- Three companies with one employer account each, two offices each in launch cities, at least one `employer_admin` user per account, 8 to 15 invites per account in mixed statuses (`pending`, `accepted`, one `revoked`), and stipends in `pledged`, `funded`, and `partially_applied`.
- Users: at least 10 tenants (mix of edu-verified and intern-verified), 10 hosts (every seeded listing has a host; at least 6 hosts with `stripeConnectOnboarded = true`), 3 employer admins, 1 admin. Seed emails use a reserved domain and are listed in `README.md` with the OTP bypass for local dev.
- Matching preferences for every seeded tenant so `/ponds` is populated.
- Four ponds: one `forming` with open seats, one `locked` with a picked listing, one `reserved` with shares, and one `booked` with a confirmed booking.
- Bookings and payments: at least one booking in each status, with matching `payment_intents`, `payouts`, and one `disputes` row in `open` and one `resolved_split`, so every dashboard and admin queue has content on first run.
- Messages: a few conversations with system messages so the inbox and pond chat are not empty.
- Reviews: three published, one awaiting the other side.
- Amenities catalog: furnished, in-unit laundry, building laundry, parking, pets allowed, air conditioning, wifi, gym, pool, dishwasher, desk, elevator, doorman, bike storage, near transit.

---

## 9. Design brief (condensed)

The full direction is in `.context/brief.md`; the tokens are in `app/globals.css`. Editorial, high-end real estate. Big confident serif headlines, clean grotesk UI, generous whitespace, thin borders, a deliberate grid, and real photography. The site must read as clearly more professional than SubLeaps.

### Palette tokens (use the Tailwind utilities, never raw hex)

| Token                   | Hex                   | Use                                                                                       |
| ----------------------- | --------------------- | ----------------------------------------------------------------------------------------- |
| `pond-ink`              | #14241B               | Primary text                                                                              |
| `pad-deep`              | #1F4D3A               | Primary brand, primary buttons, page-transition wipe                                      |
| `pad`                   | #3E7B5A               | Links, active states, focus ring, success                                                 |
| `pad-mist`              | #DCEBDD               | Soft green surfaces, selected filters, hovered card                                       |
| `lotus`                 | #E59AAE               | Accent: hovered map pins, small details; sparingly                                        |
| `lotus-deep`            | #B9506F               | Accent text and focus details; on `petal` only at 24px+ or 19px bold                      |
| `petal`                 | #F9E9ED               | Soft pink surface, used rarely                                                            |
| `water`                 | #FBFAF6               | Page background                                                                           |
| `white`                 | #FFFFFF               | Cards                                                                                     |
| `moss-50` to `moss-900` | green-tinted neutrals | Borders (`moss-200`), muted text (`moss-600`), placeholders (`moss-500`), never blue-gray |

Semantic aliases: `background`, `foreground`, `muted`, `subtle`, `border`, `border-strong`, `card`, `primary`, `secondary`, `accent`, `accent-deep`, `surface-green`, `surface-pink`, `ring`, `danger`, `success`.

### Typography

- Display: Fraunces (serif), fluid scale `text-display-2xl` through `text-display-sm`, weight 500 to 600, tight leading, used for page titles, section titles, and prices on detail pages.
- UI and body: Inter Tight, 16px body, `text-lead` for intros, `text-caption` for metadata, `.eyebrow` for small uppercase labels with tracking.
- Big sizes and whitespace are the default; crowding is a bug.

### Signature interactions (primitives in `components/motion/`)

- `ClipReveal`: `clip-path: inset(100% 0 0 0)` to `inset(0 0 0 0)` on viewport entry, ease `cubic-bezier(0.77, 0, 0.175, 1)`, 0.9 to 1.2 s.
- `LineReveal`: headline split into lines, each in an overflow-hidden wrapper, sliding up with a small stagger.
- `ImageReveal`: clip reveal plus a subtle scale from 1.08 to 1 on photos.
- `HeroReveal`: full-bleed hero image revealed by a rounded-rectangle or circle clip expanding from center, tied to scroll.
- `PageTransition`: View Transitions wipe in `pad-deep`, and a shared-element transition named `listing-hero` from a card image to the detail hero.
- Constants in `lib/motion/constants.ts` (`EASE_REVEAL`, `EASE_OUT_SOFT`, `DURATION`, `STAGGER`). Lenis mounted once in the root layout.
- Every primitive falls back to an instant reveal or opacity fade under `prefers-reduced-motion`; Lenis is disabled there.

### Never

- Emojis anywhere, in UI, copy, emails, or seed data.
- Grids of icon cards with blurbs. Explain with typography, photography, and product screenshots.
- Decorative icons. Icons only for function (close, search, map pin, chevron, check), Lucide at stroke 1.5.
- Purple or blue gradients, glassmorphism, glowing blobs, sparkles.
- Generic marketing copy. Write "Your summer place, verified and protected." and name the deposit, the 48 hours, the 6% fee.
- Pill badges everywhere, drop shadows on every card. Prefer thin `border` lines and sharp hierarchy.
- Animating layout properties; layout shift of any kind.
- Exclamation marks in UI copy. Copy is plain, specific, second person, present tense.

---

## 10. Open questions and risks

| #   | Question or risk                                                                                                                                                             | Why it matters                                                                                                                    | Current position                                                                                                                                                                                                                                                                                                              | Owner            |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| R1  | Money transmission and fund holding. Holding tenant funds before releasing to hosts may make Lilypad a money transmitter or escrow agent in some states.                     | Could require licensing or a different structure (for example Stripe holding funds under its own terms, or shorter hold windows). | Stripe stays in test mode. The UI says "payment protection", never "escrow". Legal review is a launch blocker.                                                                                                                                                                                                                | Founder          |
| R2  | Stripe Connect Express onboarding friction for students. Express requires SSN or ITIN, date of birth, and a bank account; international students may lack an SSN.            | Hosts who cannot onboard cannot be paid, which blocks supply.                                                                     | Allow listing without onboarding, block booking requests until onboarded, measure drop-off; investigate Stripe's support for ITIN-only onboarding.                                                                                                                                                                            | payments         |
| R3  | Fair housing. Gender-restricted listings and gender-preference matching may conflict with the Fair Housing Act and state law. Shared-living exemptions exist but are narrow. | Legal exposure and reputational risk; SubLeaps' terms include a fair-housing clause.                                              | Keep `gender_restriction` for shared and private rooms where the host lives or shares the unit; for `entire_place` listings default to `any` and show a warning when a host selects a restriction; gender preference in ponds is a mutual roommate preference, not a listing restriction. Confirm with counsel before launch. | Founder          |
| R4  | `.edu` verification for alumni and non-students. Many alumni keep `.edu` addresses for life.                                                                                 | Weakens "verified student" claims.                                                                                                | Accept the risk for v1; add graduation year to profile; consider student-status checks later. Intern verification via employer invite is the stronger signal.                                                                                                                                                                 | marketplace-core |
| R5  | Chargeback exposure. A tenant can dispute a card charge with their bank after funds have been released to the host.                                                          | Lilypad is liable for the chargeback on separate charges and transfers.                                                           | Handle `charge.dispute.created` by marking the intent `disputed`, pausing payouts, and reversing transfers where possible; retain the platform fee as a reserve; require move-in confirmation evidence. Quantify after the first 100 bookings.                                                                                | payments         |
| R6  | Tax reporting for hosts. Hosts receiving payouts may need 1099-K forms; Stripe Connect Express can issue them.                                                               | Compliance and host trust.                                                                                                        | Enable Stripe's 1099 product for Express accounts; collect tax details during onboarding; document thresholds in the host guide.                                                                                                                                                                                              | payments         |
| R7  | Deposit custody. The brief releases the deposit to the host with the first month. A deposit held through the stay and refunded at check-out would protect tenants more.      | Affects the state machine and the dispute flow.                                                                                   | v1 follows the brief; evaluate holding the deposit through the stay for v1.1 after legal review (R1), since a longer hold increases R1 exposure.                                                                                                                                                                              | Founder          |
| R8  | Employer stipend refunds and accounting. Unused stipend money must be returned; employers may want invoices rather than card payments.                                       | B2B sales friction and bookkeeping.                                                                                               | Card and ACH in test mode now; invoicing via Stripe Invoicing is a v1.1 candidate.                                                                                                                                                                                                                                            | employer         |
| R9  | Pond liability and co-tenant disputes. Shares are split, but a host contract is with the group.                                                                              | If one member stops paying, who is responsible.                                                                                   | v1 cancels or re-splits per POND-10; terms state each member is responsible for their own share and the group may be cancelled. Counsel to confirm.                                                                                                                                                                           | matching         |
| R10 | Geocoding and jitter accuracy. 150 m jitter in dense areas may still identify a building.                                                                                    | Host safety.                                                                                                                      | Jitter radius is configurable; neighborhoods with few buildings may need a larger radius. Review with real data.                                                                                                                                                                                                              | marketplace-core |
| R11 | Lease permission. Many student leases forbid subletting; the host attests but we do not verify.                                                                              | Listings may be removed mid-stay by landlords.                                                                                    | Attestation plus guide content; host cancellation policy covers the tenant financially.                                                                                                                                                                                                                                       | marketplace-core |

---

## 11. Metrics for v1

Counted from the database and Stripe test data during the private beta, then real data after legal review. Every metric has a SQL definition in `docs/metrics.sql` (to be written by marketplace-core) so numbers are reproducible.

| Metric                       | Definition                                                                                                         | v1 target (first summer cycle) |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| Verified sign-ups            | `users` with `isEduVerified` or `isInternVerified` true                                                            | 2,000                          |
| Listings created             | `listings` with `publishedAt` set                                                                                  | 400                            |
| Active listing share         | Active listings divided by created                                                                                 | 70%                            |
| Booking requests             | `bookings` created                                                                                                 | 600                            |
| Request acceptance rate      | `accepted` or later divided by requested                                                                           | 50%                            |
| Paid bookings                | `bookings` that reached `confirmed`                                                                                | 200                            |
| GMV                          | Sum of `baseAmountCents` for `held` or `released` intents of kind `first_month` and `recurring_rent` plus deposits | $600,000                       |
| Take rate                    | Sum of `platformFeeCents` divided by GMV excluding deposits                                                        | 6%                             |
| Pond formation rate          | Ponds reaching `locked` divided by ponds created                                                                   | 40%                            |
| Pond booking rate            | Ponds reaching `booked` divided by locked                                                                          | 50%                            |
| Employer accounts            | `employer_accounts` with at least one accepted invite                                                              | 10                             |
| Stipend funded               | Sum of `stipends.amountCents` with status `funded` or later                                                        | $100,000                       |
| Dispute rate                 | Disputes opened divided by confirmed bookings                                                                      | under 3%                       |
| Dispute resolution time      | Median hours from `openedAt` to `resolvedAt`                                                                       | under 72 h                     |
| Host onboarding completion   | Hosts with `stripeConnectOnboarded` divided by hosts with an active listing                                        | 80%                            |
| Time to first response       | Median hours from booking request to `hostRespondedAt`                                                             | under 12 h                     |
| Reduced-motion and a11y pass | Playwright reduced-motion project and axe checks passing on every landed feature                                   | 100%                           |

---

This PRD defines Lilypad v1 as a verified intern and student housing marketplace that wins on payment protection, employer partnerships, and pond matching while matching SubLeaps on every listing-board feature, with roles, flows, 54 user stories with testable acceptance criteria, and a data model tied to `db/schema/`. It also fixes the non-functional bar (performance, accessibility, security, privacy, testing), the launch footprint, the design rules, the open legal and product risks, and the metrics that decide whether v1 worked.
