-- Only the Worker service role needs direct table access.
revoke all privileges on public.bookings, public.portfolio_media from public, anon, authenticated;
-- Keep portfolio writes server-only even if another bucket has a broad policy.
create policy "Portal bucket insert requires service role" on storage.objects
  as restrictive for insert to anon, authenticated with check (bucket_id <> 'portfolio-media');
create policy "Portal bucket update requires service role" on storage.objects
  as restrictive for update to anon, authenticated
  using (bucket_id <> 'portfolio-media') with check (bucket_id <> 'portfolio-media');
create policy "Portal bucket delete requires service role" on storage.objects
  as restrictive for delete to anon, authenticated using (bucket_id <> 'portfolio-media');
