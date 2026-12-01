-- Supabase Storage buckets and object policies.
-- Requires the `storage` schema (present on every Supabase project and in
-- `supabase start`). Skip this file on a plain Postgres.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('listing-photos', 'listing-photos', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('verification-docs', 'verification-docs', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png']),
  ('dispute-evidence', 'dispute-evidence', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('message-attachments', 'message-attachments', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;--> statement-breakpoint

-- Object paths are always "<owner-scope>/<filename>" where the first folder is
-- the uuid that owns the file (user id, or listing id for listing photos).

-- listing-photos: public read; hosts write under their listing's folder.
create policy "listing_photos_public_read" on storage.objects for select
  using (bucket_id = 'listing-photos');--> statement-breakpoint
create policy "listing_photos_host_write" on storage.objects for insert
  with check (
    bucket_id = 'listing-photos'
    and public.is_listing_host(((storage.foldername(name))[1])::uuid)
  );--> statement-breakpoint
create policy "listing_photos_host_update" on storage.objects for update
  using (bucket_id = 'listing-photos' and public.is_listing_host(((storage.foldername(name))[1])::uuid));--> statement-breakpoint
create policy "listing_photos_host_delete" on storage.objects for delete
  using (bucket_id = 'listing-photos' and public.is_listing_host(((storage.foldername(name))[1])::uuid));--> statement-breakpoint

-- avatars: public read; users write under their own folder.
create policy "avatars_public_read" on storage.objects for select using (bucket_id = 'avatars');--> statement-breakpoint
create policy "avatars_own_write" on storage.objects for insert
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);--> statement-breakpoint
create policy "avatars_own_update" on storage.objects for update
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);--> statement-breakpoint
create policy "avatars_own_delete" on storage.objects for delete
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);--> statement-breakpoint

-- verification-docs: owner upload + read; admins read.
create policy "verification_docs_own_insert" on storage.objects for insert
  with check (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = auth.uid()::text);--> statement-breakpoint
create policy "verification_docs_read" on storage.objects for select
  using (bucket_id = 'verification-docs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));--> statement-breakpoint

-- dispute-evidence: owner upload + read; admins read.
create policy "dispute_evidence_own_insert" on storage.objects for insert
  with check (bucket_id = 'dispute-evidence' and (storage.foldername(name))[1] = auth.uid()::text);--> statement-breakpoint
create policy "dispute_evidence_read" on storage.objects for select
  using (bucket_id = 'dispute-evidence' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));--> statement-breakpoint

-- message-attachments: path is "<conversation_id>/<filename>"; participants read and write.
create policy "message_attachments_participant_insert" on storage.objects for insert
  with check (
    bucket_id = 'message-attachments'
    and public.is_conversation_participant(((storage.foldername(name))[1])::uuid)
  );--> statement-breakpoint
create policy "message_attachments_participant_read" on storage.objects for select
  using (
    bucket_id = 'message-attachments'
    and public.is_conversation_participant(((storage.foldername(name))[1])::uuid)
  );
