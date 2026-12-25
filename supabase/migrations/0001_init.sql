-- HELIOS — initial schema
-- Two small tables that back the first persistence features. Both are safe to
-- expose to the browser via the anon key under the row-level-security policies
-- below. Apply with the Supabase SQL editor or `supabase db push`.

-- ---------------------------------------------------------------------------
-- visits: lightweight, anonymous page-view telemetry.
-- ---------------------------------------------------------------------------
create table if not exists public.visits (
  id          bigint generated always as identity primary key,
  path        text not null,
  referrer    text,
  created_at  timestamptz not null default now()
);

alter table public.visits enable row level security;

-- Anyone may insert a visit; nobody may read them back from the client.
drop policy if exists "visits insert (anon)" on public.visits;
create policy "visits insert (anon)"
  on public.visits for insert
  to anon, authenticated
  with check (true);

-- ---------------------------------------------------------------------------
-- bookmarks: saved camera views ("postcards" of a body at a moment in time).
-- Public/global for now (no auth); tighten to per-user once accounts exist.
-- ---------------------------------------------------------------------------
create table if not exists public.bookmarks (
  id          uuid primary key default gen_random_uuid(),
  label       text not null check (char_length(label) between 1 and 120),
  target_id   text not null,
  sim_days    double precision not null,
  camera      jsonb not null,
  created_at  timestamptz not null default now()
);

alter table public.bookmarks enable row level security;

drop policy if exists "bookmarks read (anon)" on public.bookmarks;
create policy "bookmarks read (anon)"
  on public.bookmarks for select
  to anon, authenticated
  using (true);

drop policy if exists "bookmarks insert (anon)" on public.bookmarks;
create policy "bookmarks insert (anon)"
  on public.bookmarks for insert
  to anon, authenticated
  with check (true);

drop policy if exists "bookmarks delete (anon)" on public.bookmarks;
create policy "bookmarks delete (anon)"
  on public.bookmarks for delete
  to anon, authenticated
  using (true);
