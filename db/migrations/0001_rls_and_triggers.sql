-- Lilypad: helper functions, triggers, and row-level security.
-- Applies to every table in 0000_init.sql. Written by hand; keep in sync when
-- adding tables (the qa-reviewer agent checks that every new table has RLS).
--
-- Conventions
--   * Clients talk to Postgres through Supabase (PostgREST) as `anon` or
--     `authenticated`, so these policies are the real security boundary.
--   * Server code using Drizzle connects as `postgres` and bypasses RLS. It
--     must scope queries itself. Money tables are write-only from the server.
--   * "service role only" below means: no client policy exists for that verb.

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users u
    where u.id = auth.uid() and u.role = 'admin'
  );
$$;--> statement-breakpoint

create or replace function public.is_listing_host(p_listing_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.listings l
    where l.id = p_listing_id and l.host_id = auth.uid()
  );
$$;--> statement-breakpoint

create or replace function public.is_listing_visible(p_listing_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.listings l
    where l.id = p_listing_id
      and (l.status = 'active' or l.host_id = auth.uid() or public.is_admin())
  );
$$;--> statement-breakpoint

-- Tenant, host, or any share-holder on the booking.
create or replace function public.is_booking_party(p_booking_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.bookings b
    where b.id = p_booking_id
      and (b.tenant_id = auth.uid() or b.host_id = auth.uid())
  )
  or exists (
    select 1 from public.booking_shares s
    where s.booking_id = p_booking_id and s.user_id = auth.uid()
  );
$$;--> statement-breakpoint

-- Full street address is visible to the host, admins, and anyone with an
-- accepted-or-later booking on the listing.
create or replace function public.can_view_listing_address(p_listing_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select public.is_listing_host(p_listing_id)
    or public.is_admin()
    or exists (
      select 1 from public.bookings b
      left join public.booking_shares s on s.booking_id = b.id
      where b.listing_id = p_listing_id
        and b.status in ('accepted', 'awaiting_payment', 'confirmed', 'active', 'completed')
        and (b.tenant_id = auth.uid() or s.user_id = auth.uid())
    );
$$;--> statement-breakpoint

create or replace function public.is_conversation_participant(p_conversation_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_participants p
    where p.conversation_id = p_conversation_id and p.user_id = auth.uid()
  );
$$;--> statement-breakpoint

create or replace function public.is_pond_member(p_pond_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.pond_members m
    where m.pond_id = p_pond_id and m.user_id = auth.uid()
      and m.status in ('invited', 'applied', 'accepted')
  );
$$;--> statement-breakpoint

create or replace function public.is_pond_lead(p_pond_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.pond_members m
    where m.pond_id = p_pond_id and m.user_id = auth.uid()
      and m.role = 'lead' and m.status = 'accepted'
  );
$$;--> statement-breakpoint

create or replace function public.is_employer_member(p_employer_account_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.employer_members m
    where m.employer_account_id = p_employer_account_id and m.user_id = auth.uid()
  );
$$;--> statement-breakpoint

create or replace function public.is_employer_admin(p_employer_account_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.employer_members m
    where m.employer_account_id = p_employer_account_id and m.user_id = auth.uid()
      and m.role in ('owner', 'admin')
  );
$$;--> statement-breakpoint

create or replace function public.has_blocked_or_been_blocked(p_other_user uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = auth.uid() and b.blocked_id = p_other_user)
       or (b.blocker_id = p_other_user and b.blocked_id = auth.uid())
  );
$$;--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Create a public.users row for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;--> statement-breakpoint

drop trigger if exists on_auth_user_created on auth.users;--> statement-breakpoint
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();--> statement-breakpoint

-- Keep public.users.email in sync when the auth email changes.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    update public.users set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;--> statement-breakpoint

drop trigger if exists on_auth_user_email_changed on auth.users;--> statement-breakpoint
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();--> statement-breakpoint

-- updated_at maintenance for every table that has the column.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;--> statement-breakpoint

do $$
declare
  t record;
begin
  for t in
    select c.table_name
    from information_schema.columns c
    where c.table_schema = 'public' and c.column_name = 'updated_at'
  loop
    execute format('drop trigger if exists touch_updated_at on public.%I', t.table_name);
    execute format(
      'create trigger touch_updated_at before update on public.%I for each row execute function public.touch_updated_at()',
      t.table_name
    );
  end loop;
end $$;--> statement-breakpoint

-- Keep conversations.last_message_at / preview current.
create or replace function public.handle_new_message()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  update public.conversations
  set last_message_at = new.created_at,
      last_message_preview = left(new.body, 140)
  where id = new.conversation_id;
  return new;
end;
$$;--> statement-breakpoint

drop trigger if exists on_message_created on public.messages;--> statement-breakpoint
create trigger on_message_created
  after insert on public.messages
  for each row execute function public.handle_new_message();--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Public views (column-level privacy)
-- ---------------------------------------------------------------------------

-- Safe subset of users for "Hosted by" blocks, pond member lists, reviews.
create or replace view public.public_profiles
with (security_invoker = off) as
  select
    u.id,
    u.username,
    u.full_name,
    u.avatar_url,
    u.bio,
    u.university_id,
    u.company_id,
    u.is_edu_verified,
    u.is_intern_verified,
    u.is_identity_verified,
    u.created_at
  from public.users u
  where u.deactivated_at is null;--> statement-breakpoint

grant select on public.public_profiles to anon, authenticated;--> statement-breakpoint

-- Listings with the street address masked unless the viewer is allowed to see it.
create or replace view public.listings_public
with (security_invoker = on) as
  select
    l.id, l.host_id, l.slug, l.title, l.description, l.status,
    case when public.can_view_listing_address(l.id) then l.address_line1 end as address_line1,
    case when public.can_view_listing_address(l.id) then l.address_line2 end as address_line2,
    l.city_id, l.city, l.state,
    case when public.can_view_listing_address(l.id) then l.postal_code else left(l.postal_code, 3) end as postal_code,
    l.neighborhood,
    case when public.can_view_listing_address(l.id) then l.lat else l.public_lat end as lat,
    case when public.can_view_listing_address(l.id) then l.lng else l.public_lng end as lng,
    l.nearest_university_id,
    l.room_type, l.bedrooms, l.bathrooms, l.beds_available, l.max_occupants, l.furnished, l.square_feet,
    l.original_price_cents, l.price_cents, l.deposit_cents, l.utilities_included, l.utilities_estimate_cents,
    l.available_from, l.available_to, l.min_stay_days, l.terms,
    l.gender_restriction, l.house_rules, l.pets_allowed, l.smoking_allowed, l.allows_groups,
    l.is_address_verified, l.lease_allows_sublet,
    l.view_count, l.published_at, l.created_at, l.updated_at
  from public.listings l;--> statement-breakpoint

grant select on public.listings_public to anon, authenticated;--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------------
alter table public.cities enable row level security;--> statement-breakpoint
alter table public.universities enable row level security;--> statement-breakpoint
alter table public.users enable row level security;--> statement-breakpoint
alter table public.verifications enable row level security;--> statement-breakpoint
alter table public.companies enable row level security;--> statement-breakpoint
alter table public.offices enable row level security;--> statement-breakpoint
alter table public.employer_accounts enable row level security;--> statement-breakpoint
alter table public.employer_members enable row level security;--> statement-breakpoint
alter table public.intern_invites enable row level security;--> statement-breakpoint
alter table public.stipends enable row level security;--> statement-breakpoint
alter table public.stipend_allocations enable row level security;--> statement-breakpoint
alter table public.listings enable row level security;--> statement-breakpoint
alter table public.listing_photos enable row level security;--> statement-breakpoint
alter table public.amenities enable row level security;--> statement-breakpoint
alter table public.listing_amenities enable row level security;--> statement-breakpoint
alter table public.listing_availability enable row level security;--> statement-breakpoint
alter table public.saved_listings enable row level security;--> statement-breakpoint
alter table public.conversations enable row level security;--> statement-breakpoint
alter table public.conversation_participants enable row level security;--> statement-breakpoint
alter table public.messages enable row level security;--> statement-breakpoint
alter table public.bookings enable row level security;--> statement-breakpoint
alter table public.booking_shares enable row level security;--> statement-breakpoint
alter table public.payment_intents enable row level security;--> statement-breakpoint
alter table public.payouts enable row level security;--> statement-breakpoint
alter table public.webhook_events enable row level security;--> statement-breakpoint
alter table public.disputes enable row level security;--> statement-breakpoint
alter table public.ponds enable row level security;--> statement-breakpoint
alter table public.pond_members enable row level security;--> statement-breakpoint
alter table public.matching_preferences enable row level security;--> statement-breakpoint
alter table public.reviews enable row level security;--> statement-breakpoint
alter table public.reports enable row level security;--> statement-breakpoint
alter table public.user_blocks enable row level security;--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Reference data: public read, admin write
-- ---------------------------------------------------------------------------
create policy "cities_read" on public.cities for select using (true);--> statement-breakpoint
create policy "cities_admin_write" on public.cities for all using (public.is_admin()) with check (public.is_admin());--> statement-breakpoint

create policy "universities_read" on public.universities for select using (true);--> statement-breakpoint
create policy "universities_admin_write" on public.universities for all using (public.is_admin()) with check (public.is_admin());--> statement-breakpoint

create policy "amenities_read" on public.amenities for select using (true);--> statement-breakpoint
create policy "amenities_admin_write" on public.amenities for all using (public.is_admin()) with check (public.is_admin());--> statement-breakpoint

create policy "companies_read" on public.companies for select using (true);--> statement-breakpoint
create policy "companies_admin_write" on public.companies for all using (public.is_admin()) with check (public.is_admin());--> statement-breakpoint

create policy "offices_read" on public.offices for select using (true);--> statement-breakpoint
create policy "offices_admin_write" on public.offices for all using (public.is_admin()) with check (public.is_admin());--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Users and verifications
-- ---------------------------------------------------------------------------
-- Full row only to self and admins. Everyone else reads public_profiles.
create policy "users_select_own" on public.users for select using (id = auth.uid() or public.is_admin());--> statement-breakpoint
create policy "users_update_own" on public.users for update using (id = auth.uid()) with check (id = auth.uid());--> statement-breakpoint
create policy "users_admin_all" on public.users for all using (public.is_admin()) with check (public.is_admin());--> statement-breakpoint
-- Note: role, is_*_verified and stripe_* columns must only be changed by the
-- server. A column-level guard lives in the trigger below.

create or replace function public.guard_user_protected_columns()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.is_edu_verified := old.is_edu_verified;
    new.is_intern_verified := old.is_intern_verified;
    new.is_identity_verified := old.is_identity_verified;
    new.stripe_customer_id := old.stripe_customer_id;
    new.stripe_connect_account_id := old.stripe_connect_account_id;
    new.stripe_connect_onboarded := old.stripe_connect_onboarded;
    new.email := old.email;
  end if;
  return new;
end;
$$;--> statement-breakpoint

drop trigger if exists guard_user_protected_columns on public.users;--> statement-breakpoint
create trigger guard_user_protected_columns
  before update on public.users
  for each row execute function public.guard_user_protected_columns();--> statement-breakpoint

create policy "verifications_select_own" on public.verifications for select using (user_id = auth.uid() or public.is_admin());--> statement-breakpoint
create policy "verifications_insert_own" on public.verifications for insert with check (user_id = auth.uid() and status = 'pending');--> statement-breakpoint
create policy "verifications_admin_write" on public.verifications for update using (public.is_admin()) with check (public.is_admin());--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Employers
-- ---------------------------------------------------------------------------
create policy "employer_accounts_select" on public.employer_accounts for select
  using (public.is_employer_member(id) or public.is_admin());--> statement-breakpoint
create policy "employer_accounts_update" on public.employer_accounts for update
  using (public.is_employer_admin(id) or public.is_admin()) with check (public.is_employer_admin(id) or public.is_admin());--> statement-breakpoint
-- insert: service role only (server action creates account + owner member atomically)

create policy "employer_members_select" on public.employer_members for select
  using (user_id = auth.uid() or public.is_employer_member(employer_account_id) or public.is_admin());--> statement-breakpoint
create policy "employer_members_manage" on public.employer_members for all
  using (public.is_employer_admin(employer_account_id) or public.is_admin())
  with check (public.is_employer_admin(employer_account_id) or public.is_admin());--> statement-breakpoint

create policy "intern_invites_employer" on public.intern_invites for all
  using (public.is_employer_member(employer_account_id) or public.is_admin())
  with check (public.is_employer_member(employer_account_id) or public.is_admin());--> statement-breakpoint
create policy "intern_invites_intern_select" on public.intern_invites for select
  using (intern_user_id = auth.uid() or lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));--> statement-breakpoint

create policy "stipends_select" on public.stipends for select
  using (intern_user_id = auth.uid() or public.is_employer_member(employer_account_id) or public.is_admin());--> statement-breakpoint
-- stipend writes: service role only

create policy "stipend_allocations_select" on public.stipend_allocations for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.stipends s
      where s.id = stipend_id
        and (s.intern_user_id = auth.uid() or public.is_employer_member(s.employer_account_id))
    )
  );--> statement-breakpoint
-- stipend_allocation writes: service role only

-- ---------------------------------------------------------------------------
-- Listings
-- ---------------------------------------------------------------------------
-- Clients should read through listings_public (address masking). The base
-- table policy still gates which rows exist at all.
create policy "listings_select" on public.listings for select
  using (status = 'active' or host_id = auth.uid() or public.is_admin());--> statement-breakpoint
create policy "listings_insert_host" on public.listings for insert
  with check (host_id = auth.uid() and status in ('draft', 'pending_review'));--> statement-breakpoint
create policy "listings_update_host" on public.listings for update
  using (host_id = auth.uid() or public.is_admin()) with check (host_id = auth.uid() or public.is_admin());--> statement-breakpoint
create policy "listings_delete_host" on public.listings for delete
  using ((host_id = auth.uid() and status in ('draft', 'archived')) or public.is_admin());--> statement-breakpoint

create policy "listing_photos_select" on public.listing_photos for select using (public.is_listing_visible(listing_id));--> statement-breakpoint
create policy "listing_photos_host_write" on public.listing_photos for all
  using (public.is_listing_host(listing_id) or public.is_admin())
  with check (public.is_listing_host(listing_id) or public.is_admin());--> statement-breakpoint

create policy "listing_amenities_select" on public.listing_amenities for select using (public.is_listing_visible(listing_id));--> statement-breakpoint
create policy "listing_amenities_host_write" on public.listing_amenities for all
  using (public.is_listing_host(listing_id) or public.is_admin())
  with check (public.is_listing_host(listing_id) or public.is_admin());--> statement-breakpoint

create policy "listing_availability_select" on public.listing_availability for select using (public.is_listing_visible(listing_id));--> statement-breakpoint
create policy "listing_availability_host_write" on public.listing_availability for all
  using (public.is_listing_host(listing_id) or public.is_admin())
  with check (public.is_listing_host(listing_id) or public.is_admin());--> statement-breakpoint

create policy "saved_listings_own" on public.saved_listings for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Messaging
-- ---------------------------------------------------------------------------
create policy "conversations_select" on public.conversations for select
  using (public.is_conversation_participant(id) or public.is_admin());--> statement-breakpoint
-- conversation insert: service role (server action creates thread + participants)

create policy "conversation_participants_select" on public.conversation_participants for select
  using (public.is_conversation_participant(conversation_id) or public.is_admin());--> statement-breakpoint
create policy "conversation_participants_update_own" on public.conversation_participants for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());--> statement-breakpoint

create policy "messages_select" on public.messages for select
  using (public.is_conversation_participant(conversation_id) or public.is_admin());--> statement-breakpoint
create policy "messages_insert" on public.messages for insert
  with check (
    sender_id = auth.uid()
    and public.is_conversation_participant(conversation_id)
    and not exists (
      select 1 from public.conversation_participants p
      where p.conversation_id = messages.conversation_id
        and p.user_id <> auth.uid()
        and public.has_blocked_or_been_blocked(p.user_id)
    )
  );--> statement-breakpoint
create policy "messages_update_own" on public.messages for update
  using (sender_id = auth.uid()) with check (sender_id = auth.uid());--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Bookings and money (reads for parties; all writes from the server)
-- ---------------------------------------------------------------------------
create policy "bookings_select" on public.bookings for select using (public.is_booking_party(id) or public.is_admin());--> statement-breakpoint
create policy "booking_shares_select" on public.booking_shares for select using (public.is_booking_party(booking_id) or public.is_admin());--> statement-breakpoint
create policy "payment_intents_select" on public.payment_intents for select
  using (payer_id = auth.uid() or (booking_id is not null and public.is_booking_party(booking_id)) or public.is_admin());--> statement-breakpoint
create policy "payouts_select" on public.payouts for select using (host_id = auth.uid() or public.is_admin());--> statement-breakpoint
create policy "webhook_events_admin" on public.webhook_events for select using (public.is_admin());--> statement-breakpoint

create policy "disputes_select" on public.disputes for select using (public.is_booking_party(booking_id) or public.is_admin());--> statement-breakpoint
create policy "disputes_insert_party" on public.disputes for insert
  with check (opened_by = auth.uid() and public.is_booking_party(booking_id));--> statement-breakpoint
create policy "disputes_admin_update" on public.disputes for update using (public.is_admin()) with check (public.is_admin());--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Ponds and matching
-- ---------------------------------------------------------------------------
create policy "ponds_select" on public.ponds for select
  using ((status = 'forming' and is_open) or public.is_pond_member(id) or created_by = auth.uid() or public.is_admin());--> statement-breakpoint
create policy "ponds_insert" on public.ponds for insert with check (created_by = auth.uid());--> statement-breakpoint
create policy "ponds_update_lead" on public.ponds for update
  using (public.is_pond_lead(id) or created_by = auth.uid() or public.is_admin())
  with check (public.is_pond_lead(id) or created_by = auth.uid() or public.is_admin());--> statement-breakpoint

create policy "pond_members_select" on public.pond_members for select
  using (
    user_id = auth.uid()
    or public.is_pond_member(pond_id)
    or exists (select 1 from public.ponds p where p.id = pond_id and p.status = 'forming' and p.is_open)
    or public.is_admin()
  );--> statement-breakpoint
create policy "pond_members_apply" on public.pond_members for insert
  with check (
    user_id = auth.uid()
    and status = 'applied'
    and exists (select 1 from public.ponds p where p.id = pond_id and p.status = 'forming' and p.is_open)
  );--> statement-breakpoint
create policy "pond_members_update" on public.pond_members for update
  using (user_id = auth.uid() or public.is_pond_lead(pond_id) or public.is_admin())
  with check (user_id = auth.uid() or public.is_pond_lead(pond_id) or public.is_admin());--> statement-breakpoint

create policy "matching_preferences_own" on public.matching_preferences for all
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Trust
-- ---------------------------------------------------------------------------
create policy "reviews_select" on public.reviews for select
  using (published_at is not null or author_id = auth.uid() or public.is_admin());--> statement-breakpoint
create policy "reviews_insert" on public.reviews for insert
  with check (author_id = auth.uid() and public.is_booking_party(booking_id));--> statement-breakpoint
create policy "reviews_update_own_unpublished" on public.reviews for update
  using ((author_id = auth.uid() and published_at is null) or public.is_admin())
  with check ((author_id = auth.uid() and published_at is null) or public.is_admin());--> statement-breakpoint

create policy "reports_select" on public.reports for select using (reporter_id = auth.uid() or public.is_admin());--> statement-breakpoint
create policy "reports_insert" on public.reports for insert with check (reporter_id = auth.uid());--> statement-breakpoint
create policy "reports_admin_update" on public.reports for update using (public.is_admin()) with check (public.is_admin());--> statement-breakpoint

create policy "user_blocks_own" on public.user_blocks for all
  using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());--> statement-breakpoint

-- ---------------------------------------------------------------------------
-- Realtime: messages stream to participants only (RLS is enforced on
-- postgres_changes). Add the table to the publication.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages;
    alter publication supabase_realtime add table public.conversation_participants;
  end if;
exception when duplicate_object then null;
end $$;
