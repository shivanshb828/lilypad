# Pond matching

How Lilypad groups individual interns into ponds for multi-bedroom units. The engine lives in `lib/matching/` and is a set of pure, deterministic functions over plain objects. It never touches the database; server actions load rows, map them to the types in `lib/matching/types.ts`, call the engine, and write the result.

## 1. Inputs

### Candidates

One `MatchCandidate` per intern, built from the `matching_preferences` row joined with the intern's office. Rows missing a city, dates, or budget are excluded before they reach the engine.

| Field                                                | Source                                                       | Used by                      |
| ---------------------------------------------------- | ------------------------------------------------------------ | ---------------------------- |
| `userId`                                             | `matching_preferences.user_id`                               | identity, tie-break          |
| `cityId`                                             | `city_id`                                                    | hard: same city              |
| `checkIn`, `checkOut`                                | `check_in`, `check_out` (ISO `YYYY-MM-DD`)                   | hard: dates; soft: dates     |
| `dateFlexDays`                                       | `date_flex_days`                                             | hard: dates                  |
| `budgetMinCents`, `budgetMaxCents`                   | `budget_min_cents`, `budget_max_cents` (per person, monthly) | hard: budget; soft: budget   |
| `companyId`                                          | `company_id`                                                 | soft: company                |
| `officeId`, `officeCityId`, `officeLat`, `officeLng` | `office_id` joined to `offices`                              | soft: commute, company       |
| `maxCommuteMinutes`, `commuteMode`                   | `max_commute_minutes`, `commute_mode`                        | soft: commute                |
| `gender`, `genderPreference`                         | `gender`, `gender_preference`                                | hard: gender                 |
| `bedroomPreference`                                  | `bedroom_preference`                                         | hard: bedrooms               |
| `sleepSchedule`                                      | `sleep_schedule` (early, flexible, late)                     | soft: sleep                  |
| `cleanliness`                                        | `cleanliness` (1 relaxed to 5 very tidy)                     | soft: cleanliness            |
| `guests`                                             | `guests` (1 rarely to 5 often)                               | soft: guests                 |
| `smoking`                                            | `smoking` (never, outside_only, ok)                          | hard: smoking; soft: smoking |
| `updatedAt`                                          | `updated_at`                                                 | tie-break                    |

### Listings

A `MatchListing` is the subset of a `listings` row the engine needs: `id`, `cityId`, `bedrooms`, `priceCents` (monthly rent for the whole unit), `availableFrom`, `availableTo`, `minStayDays`, `genderRestriction`, `allowsGroups`, `lat`, `lng`. The engine works with the precise coordinates, never the jittered public ones.

### Ponds

A `PondContext` mirrors the `ponds` row: `id`, `status`, `cityId`, `listingId`, `targetSize`, dates, budget window, `genderPreference`, `createdAt`, `expiresAt`. Formation uses `cityId`, `genderPreference`, and `targetSize`.

## 2. Hard constraints

`checkHardConstraints(members, listing | null, { plannedSize? })` returns `{ ok: true }` or `{ ok: false, reasons }`. Every failing constraint is reported, with the offending user id after a colon where relevant. Members are passed lead first. A group that fails any constraint is incompatible and is never scored.

| #   | Constraint          | Rule                                                                                                                                                                                                                                                                                  | Reason code                                                                       |
| --- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 1   | Same city           | Every member has the same `cityId`. If a listing is given and has a `cityId`, it must match too.                                                                                                                                                                                      | `city_mismatch`, `listing_city_mismatch`                                          |
| 2   | Date overlap        | The common window (section 2.1) must exist and be at least `listing.minStayDays` long, or 30 days when no listing is attached (`DEFAULT_MIN_STAY_DAYS`).                                                                                                                              | `no_date_overlap`, `date_window_too_short:<days><<min>`                           |
| 3   | Budget              | With a listing: each member's share (section 2.2) must be inside their `[budgetMinCents, budgetMaxCents]`. Without a listing: the members' ranges must intersect (`max(min) <= min(max)`).                                                                                            | `budget_share_out_of_range:<userId>`, `budget_ranges_disjoint`                    |
| 4   | Gender preference   | Symmetric. If any member A has `women_only`, every member including A must have `gender = woman`; `men_only` likewise requires `man`. `nonbinary`, `prefer_not_to_say`, and null never satisfy a restriction. The listing's `genderRestriction` applies to every member the same way. | `gender_preference_conflict:<userId of A>`, `listing_gender_restriction:<userId>` |
| 5   | Smoking             | A `never` member cannot be grouped with an `ok` member. `outside_only` is compatible with both.                                                                                                                                                                                       | `smoking_conflict`                                                                |
| 6   | Bedrooms and groups | With a listing: `bedroomsRequired = privateOnlyCount + ceil(sharedOkCount / 2)` must be `<= listing.bedrooms`. A group of two or more needs `allowsGroups = true`.                                                                                                                    | `bedrooms_insufficient:<required>><bedrooms>`, `listing_disallows_groups`         |

### 2.1 Common date window

Each member's flexed range is `[checkIn - dateFlexDays, checkOut + dateFlexDays]`. `commonDateWindow(members, listing?)` intersects all flexed ranges, then clips to `[availableFrom, availableTo]` when a listing is given. Its length in days is `differenceInCalendarDays(end, start)` (nights). A window whose end is not after its start is null. All date math goes through date-fns on ISO `YYYY-MM-DD` strings.

### 2.2 Shares

`computeShares(priceCents, memberIds, splitAcross = memberIds.length)` splits the rent evenly, in cents, with the remainder going to the lead (`memberIds[0]`). Example: 100001 across three people is 33335 for the lead and 33333 for the others.

While a pond is still forming, shares are computed as if `max(members.length, plannedSize)` people split the rent (`plannedSize` is the pond's `targetSize`). Otherwise a 2-of-3 group on a 3-bedroom unit would be rejected for a share nobody will pay. Once membership is fixed (ranking listings for a locked pond, computing shares at lock or reservation) the actual member count is used.

## 3. Soft scoring

`scoreGroup(members, listing | null, { plannedSize? })` returns `{ score, breakdown }`. `score` is an integer 0 to 100. The breakdown lists every component with its weight, raw value (0 to 1, four decimals), points (`weight * raw`, two decimals), and whether it was applicable.

| Component   | Weight  | Type              | Raw formula                                                                                              |
| ----------- | ------- | ----------------- | -------------------------------------------------------------------------------------------------------- |
| dates       | 20      | listing-dependent | mean over members of `min(1, windowDays / requestedDays_i)`; `requestedDays_i = checkOut_i - checkIn_i`  |
| budget      | 15      | listing-dependent | mean over members of `clamp(1 - abs(share - mid_i) / half_i)`; `mid_i`, `half_i` from the member's range |
| commute     | 20      | listing-dependent | mean over members with an office of `clamp(1.5 - minutes_i / maxCommuteMinutes_i)`                       |
| company     | 10      | pairwise          | 1 same company; 0.5 different company, same office city; else 0                                          |
| sleep       | 10      | pairwise          | 1 same; 0.75 if either is `flexible`; 0 for early vs late                                                |
| cleanliness | 10      | pairwise          | `1 - abs(a - b) / 4` on the 1 to 5 scale                                                                 |
| guests      | 10      | pairwise          | `1 - abs(a - b) / 4` on the 1 to 5 scale                                                                 |
| smoking     | 5       | pairwise          | never = 1, outside_only = 2, ok = 3; `1 - abs(a - b) / 2`                                                |
| **total**   | **100** |                   | lifestyle (sleep + cleanliness + guests + smoking) = 35                                                  |

Pairwise components are averaged over all member pairs. A group of three has three pairs; a group of four has six.

Commute minutes come from `lib/matching/geo.ts`: `haversineKm(listing, office)` is the great-circle distance; `estimateCommuteMinutes(km, mode) = round(overhead + (km * 1.3 / speed) * 60)`. The detour factor 1.3 converts straight-line to street distance.

| Mode    | Speed (km/h) | Overhead (min) |
| ------- | ------------ | -------------- |
| walk    | 4.5          | 0              |
| bike    | 14           | 3              |
| transit | 18           | 8              |
| drive   | 28           | 5              |

The commute raw gives full credit at half the member's limit, 0.5 at the limit, and 0 at 1.5 times the limit.

Without a listing, the budget share is the midpoint of the group's common budget range `[max(min), min(max)]`; the dates window is not clipped; commute is not applicable.

### 3.1 Applicability and the final score

A component is not applicable when it cannot be computed: commute with no listing or when no member has office coordinates, and every pairwise component for a single member. Inapplicable components contribute 0 points and their weight is dropped from the denominator:

```
score = round(100 * sum(points of applicable components) / sum(weights of applicable components))
```

With every component applicable this is simply `round(sum(points))`. The rounding order (raw to 4 decimals, points to 2 decimals, then the integer score) is fixed so the breakdown shown to users always sums to the score they see.

### 3.2 Worked example

Listing: 3 bedrooms in Westwood (34.0633, -118.4456), 540000 cents/month, available 2027-06-15 to 2027-08-31, minimum stay 30 days, any gender, groups allowed.

| Member     | Dates (flex)              | Budget (cents)   | Company / office                | Commute         | Sleep    | Clean | Guests | Smoking      |
| ---------- | ------------------------- | ---------------- | ------------------------------- | --------------- | -------- | ----- | ------ | ------------ |
| Ana (lead) | 06-07 to 08-27, 81 d (7)  | 150000 to 200000 | Acme, Santa Monica              | transit, max 45 | early    | 4     | 2      | never        |
| Ben        | 06-14 to 09-03, 81 d (5)  | 160000 to 220000 | Acme, Santa Monica              | bike, max 40    | flexible | 3     | 3      | never        |
| Chloe      | 06-01 to 08-20, 80 d (10) | 140000 to 190000 | Globex, Culver City (same city) | drive, max 45   | late     | 4     | 2      | outside_only |

Hard constraints: same city; flexed ranges intersect at 2027-06-09 to 2027-08-30, clipped to the listing gives 2027-06-15 to 2027-08-30 = 76 days, at least 30; shares are 180000 each, inside every range; no gender restrictions; never and outside_only may share; three private_only members need 3 bedrooms. All pass.

| Component   | Working                                                                                                                                                     | Raw    | Points |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------ |
| dates       | 76/81 = 0.9383, 76/81 = 0.9383, 76/80 = 0.95; mean                                                                                                          | 0.9422 | 18.84  |
| budget      | Ana 1 - 5000/25000 = 0.8; Ben 1 - 10000/30000 = 0.6667; Chloe 1 - 15000/25000 = 0.4; mean                                                                   | 0.6222 | 9.33   |
| commute     | Santa Monica is 6.43 km: transit 36 min, 1.5 - 36/45 = 0.7; bike 39 min, 1.5 - 39/40 = 0.525; Culver City 6.52 km: drive 23 min, 1.5 - 23/45 = 0.9889; mean | 0.738  | 14.76  |
| company     | Ana-Ben 1 (Acme); Ana-Chloe 0.5 (same office city); Ben-Chloe 0.5; mean                                                                                     | 0.6667 | 6.67   |
| sleep       | early-flexible 0.75; early-late 0; flexible-late 0.75; mean                                                                                                 | 0.5    | 5.00   |
| cleanliness | 4-3 0.75; 4-4 1; 3-4 0.75; mean                                                                                                                             | 0.8333 | 8.33   |
| guests      | 2-3 0.75; 2-2 1; 3-2 0.75; mean                                                                                                                             | 0.8333 | 8.33   |
| smoking     | never-never 1; never-outside 0.5; never-outside 0.5; mean                                                                                                   | 0.6667 | 3.33   |
| **score**   | 18.84 + 9.33 + 14.76 + 6.67 + 5.00 + 8.33 + 8.33 + 3.33 = 74.59                                                                                             |        | **75** |

Without the listing the same three score 78: dates 1.0 (the unclipped window is 82 days), budget 0.7 (proxy share 175000), commute not applicable, so `(20 + 10.5 + 6.67 + 5 + 8.33 + 8.33 + 3.33) / 80 * 100 = 77.7`.

`lib/matching/score.test.ts` asserts these exact numbers; change both or neither.

### 3.3 Pairwise score

`scorePair(a, b)` is `scoreGroup([a, b], null)`: the two interns' date, budget, company, and lifestyle fit with commute left out. It is symmetric and is what the "people you could pond with" list uses before any listing is involved.

## 4. Group formation

`suggestMembers({ pond, seedMembers, candidates, listing, targetSize? })` in `lib/matching/form-groups.ts`:

1. Filter candidates to those eligible for the pond: not already a member, same `cityId` as the pond (when set), and satisfying the pond's `genderPreference`. Duplicates are dropped.
2. Sort the eligible list by `updatedAt` ascending, then `userId` ascending. This is the only ordering the algorithm depends on.
3. Start with `seedMembers` (the pond's accepted members, lead first).
4. While the group is below `targetSize`: for each remaining candidate in order, form the trial group, skip it if `checkHardConstraints(trial, listing, { plannedSize: targetSize })` fails, otherwise score it with `scoreGroup`. Keep the candidate with the highest integer score; on a tie the earlier candidate in the sorted order wins (strict greater-than). If no candidate fits, stop.
5. Add the winner, remove it from the remaining list, repeat.

The result is a `GroupProposal`: the full member list in join order, the `added` list with the group score after each addition, the final score and breakdown, and `isComplete`. The same inputs always produce the same proposal regardless of the order candidates were loaded in.

`rankCandidatesForPond(pond, members, candidates, listing)` is the suggestion list shown to a lead: every eligible candidate who keeps the hard constraints satisfied, scored as if added, best first with the same tie order. The top of this list is the replacement pool used in section 6.

`rankListingsForPond(members, listings)` scores a fixed group against each listing. Listings failing a hard constraint are returned in `excluded` with their reasons; the rest are in `ranked`, ordered by score, then lower rent, then listing id, each with the per-member shares.

Greedy formation is not globally optimal, which is acceptable: it is fast, explainable step by step, and reproducible.

## 5. Lifecycle

| From      | To        | Trigger                                                                                              |
| --------- | --------- | ---------------------------------------------------------------------------------------------------- |
| forming   | locked    | Lead locks. Requires at least 2 accepted members and `checkHardConstraints` passing (`canLock`).     |
| forming   | dissolved | Lead dissolves, every member leaves, or the pond expires.                                            |
| locked    | forming   | A member leaves and the pond drops below 2, or the recomputed shares exceed a budget (section 6).    |
| locked    | reserved  | Pond picks a listing, sends a booking request, and the host accepts. Shares are fixed at this point. |
| locked    | dissolved | Lead dissolves.                                                                                      |
| reserved  | locked    | Host declines or the booking request is withdrawn with at least 2 members left.                      |
| reserved  | forming   | Booking request withdrawn with fewer than 2 members left.                                            |
| reserved  | booked    | Every member has paid their share through Lilypad.                                                   |
| reserved  | dissolved | Lead dissolves before any payment is made.                                                           |
| booked    | dissolved | Booking cancelled or completed (money handled per `docs/payments.md`).                               |
| dissolved | (none)    | Terminal.                                                                                            |

`POND_TRANSITIONS` and `canTransition(from, to)` in `lib/matching/lifecycle.ts` encode exactly this table. Self-transitions are never allowed.

Stage details:

- **forming.** Open. Members apply or are invited; the lead accepts or declines. The engine may auto-suggest members when `acceptsSuggestions` is true. A forming pond expires `FORMING_TTL_DAYS` (21) after creation unless `expiresAt` says otherwise (`isExpired`); expiry dissolves it.
- **locked.** No new members. `canLock` returns the shares when a target listing is already attached, otherwise shares are null until reservation. The pond can still change its target listing while locked.
- **reserved.** The pond sent a booking request for one listing and the host accepted. Shares are computed with `computeShares(priceCents, memberIds)` over the actual members, remainder to the lead, and stored on `pond_members.share_cents`.
- **booked.** Every member paid their share. Money state is owned by `lib/payments/`.
- **dissolved.** Terminal; `dissolvedAt` is set.

## 6. Drop-outs

`onMemberLeft(pond, remainingMembers, stage, { leavingUserId, leaverWasLead, listing, now })` returns a discriminated union the server action applies. `remainingMembers` are the accepted members still in the pond, lead first; when the leaver was the lead, the first remaining member becomes lead and the action carries `newLeadUserId`.

| Stage     | Condition                                                      | Action                                                                                                          |
| --------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| forming   | no members left                                                | `dissolve` (`no_members`)                                                                                       |
| forming   | otherwise                                                      | `remove_member`                                                                                                 |
| locked    | fewer than 2 remain                                            | `unlock` (`below_minimum`), pond returns to forming, suggestions reopen                                         |
| locked    | listing attached and a recomputed share leaves someone's range | `unlock` (`shares_over_budget`), pond returns to forming, suggestions reopen                                    |
| locked    | otherwise                                                      | `recompute_shares` (shares null when no listing is attached yet)                                                |
| reserved  | always                                                         | `open_replacement_window` with `deadline = now + 48h`; the lead invites from the top of `rankCandidatesForPond` |
| booked    | always                                                         | `hold_share_obligation`: the leaver's share stays due until a replacement is approved by the host               |
| dissolved | always                                                         | `noop`                                                                                                          |

When a reserved pond's window closes without a replacement, `onReplacementWindowExpired(remainingMembers, listing)` decides:

- `absorb_share` when at least 2 members remain and every recomputed share is inside each member's budget range. The pond stays reserved with the new shares.
- `withdraw_booking_request` otherwise. The pond returns to `locked` with 2 or more members, or `forming` with fewer.

In `booked`, the replacement must pass the hard constraints for the existing group and the listing and be approved by the host; until then the leaver remains liable for their share. Refunds for a leaver who already paid follow the partial refund rules in `docs/payments.md`.

## 7. Privacy

Other users' raw answers are never shown. Before two interns are in the same pond, the UI shows only aggregate compatibility from `describeCompatibility(breakdown)`: for each applicable component, one of "Strong match on sleep schedule" (raw at least 0.85), "Good match on cleanliness" (at least 0.6), or "Different guests preferences". These notes contain no numbers and no answer values. The `introduction` text is shared only after both sides are accepted into the same pond. The engine receives precise listing coordinates for commute math, but the map shows the jittered public ones.

## 8. Testing

Everything in `lib/matching/` is a pure function over plain objects, so tests need no database or mocks. Fixtures live in `lib/matching/test-fixtures.ts`, including the worked example above. Each module has a test file next to it:

- `geo.test.ts`: known distances, symmetry, mode ordering, the example minutes.
- `constraints.test.ts`: one or more cases per hard constraint, plus window, share, and bedroom helpers.
- `score.test.ts`: the worked example component by component, applicability rules, symmetry, determinism.
- `form-groups.test.ts`: ten candidates covering every exclusion path, expected join order, both tie-breaks, input-order independence, listing ranking.
- `lifecycle.test.ts`: the transition table, lock rules, expiry, every drop-out branch.

When changing a weight or formula, update this document and the tests in the same commit.
