-- Jalankan sekali di Supabase: SQL Editor > New query > tempel semua > Run.
create table if not exists public.media (
  id text primary key, name text not null, type text not null,
  date text not null, added bigint not null, size bigint not null,
  path text not null, thumb text, uploader text not null, device text not null
);
alter table public.media enable row level security;
grant select, insert, delete on public.media to authenticated;

drop policy if exists tim_media on public.media;
create policy tim_media on public.media for all to authenticated
  using ((auth.jwt() ->> 'email') = 'tim@dokumentasi27.app')
  with check ((auth.jwt() ->> 'email') = 'tim@dokumentasi27.app');

insert into storage.buckets (id, name, public) values ('arsip', 'arsip', false)
on conflict (id) do nothing;

drop policy if exists tim_arsip on storage.objects;
create policy tim_arsip on storage.objects for all to authenticated
  using (bucket_id = 'arsip' and (auth.jwt() ->> 'email') = 'tim@dokumentasi27.app')
  with check (bucket_id = 'arsip' and (auth.jwt() ->> 'email') = 'tim@dokumentasi27.app');
