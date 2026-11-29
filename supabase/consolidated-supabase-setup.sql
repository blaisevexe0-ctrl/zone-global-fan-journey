-- =====================================================================
-- CM ENTERTAINMENT — ZONÉ BOY
-- CONSOLIDATED SUPABASE SETUP — run this ONE file, top to bottom.
-- =====================================================================
-- This file merges, in the correct order:
--     supabase/migrations/20261129120000_artist_accounts_author_attribution.sql
--     supabase/migrations/20261129130000_promotions_system.sql
--     supabase/artist-account-linking.sql
-- plus the dependency and verification queries needed to prove it worked.
--
-- Order of work:
--   0. Preflight (read-only): dependencies present? four logins present?
--   1. Author attribution columns + safe backfill  (fixes "posted by ZONÉ FAN")
--   2. artist_accounts table + RLS
--   3. Authorization helpers (is_artist_account, current_artist_id)
--   4. posts / Announcement / likes / comments RLS policies
--   5. Storage bucket + per-artist folder policies
--   6. Promotions table, constraints, trigger, RLS, grants
--   7. Link the four official logins to their artist rows
--   8. Verification (read-only) — four linked logins = setup complete
--
-- Safety:
--   * Additive and idempotent. Nothing is dropped, deleted or truncated,
--     and no existing row changes its id. Safe to run more than once.
--   * The whole file runs in ONE transaction: if any statement fails,
--     everything rolls back, so the database is never left half-migrated.
--   * RLS stays enabled on every table it touches. No policy is loosened;
--     every policy is dropped-and-recreated with the same or tighter rules.
--
-- HOW TO RUN
--   1. Supabase dashboard -> SQL Editor -> New query.
--   2. Paste this entire file, press Run.
--   3. If it stops with "MISSING DEPENDENCY", run section 0 on its own
--      (it is read-only), fix what it names, then run the file again.
--   4. Read section 8. Each of SEOHA / JUN / RYU / RAON should show
--      linked_logins = 1. That is the proof the setup is complete.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 0. PREFLIGHT (read-only — nothing here changes data)
-- ---------------------------------------------------------------------

-- 0a. Tables and helper functions this script depends on.
select 'public.is_admin()' as dependency,
       exists (
         select 1 from pg_proc p
           join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public' and p.proname = 'is_admin'
       ) as present
union all
select 'public.artists',      to_regclass('public.artists')       is not null
union all
select 'public.posts',        to_regclass('public.posts')         is not null
union all
select 'public."Announcement"', to_regclass('public."Announcement"') is not null
union all
select 'public.likes',        to_regclass('public.likes')         is not null
union all
select 'public.comments',     to_regclass('public.comments')      is not null
union all
select 'storage.objects',     to_regclass('storage.objects')      is not null
union all
select 'auth.users',          to_regclass('auth.users')           is not null
order by 1;

-- 0b. Do the four official logins already exist in Authentication?
--     Never create a second account for an address that is already here.
with official(artist_name, email) as (
  values
    ('SEOHA', 'seoha.zoneboy@gmail.com'),
    ('JUN',   'jun.zoneboy@gmail.com'),
    ('RYU',   'ryu.zoneboy@gmail.com'),
    ('RAON',  'raon.zoneboy@gmail.com')
)
select
  o.artist_name                                                        as artist,
  o.email                                                              as login_email,
  exists (select 1 from auth.users u where lower(u.email) = lower(o.email)) as auth_user_exists,
  (select u.id from auth.users u where lower(u.email) = lower(o.email) limit 1) as auth_user_id,
  (select u.email_confirmed_at is not null
     from auth.users u where lower(u.email) = lower(o.email) limit 1)  as email_confirmed,
  exists (
    select 1 from public.artists a
     where o.artist_name = any (
       string_to_array(
         upper(regexp_replace(
           coalesce(a.stage_name, a.name, '') || ' ' || coalesce(a.slug, ''),
           '[^A-Za-z]+', ' ', 'g')),
         ' ')
     )
  )                                                                    as artist_row_exists
from official o
order by o.artist_name;

-- 0c. Ambiguity guard: each official name must match exactly ONE artist row,
--     otherwise a login could be attached to the wrong member.
with official(artist_name) as (
  values ('SEOHA'), ('JUN'), ('RYU'), ('RAON')
)
select o.artist_name,
       count(a.id) as matching_artist_rows
from official o
left join public.artists a
  on o.artist_name = any (
       string_to_array(
         upper(regexp_replace(
           coalesce(a.stage_name, a.name, '') || ' ' || coalesce(a.slug, ''),
           '[^A-Za-z]+', ' ', 'g')),
         ' ')
     )
group by o.artist_name
having count(a.id) <> 1
order by 1;
-- Expect ZERO rows here. Rows returned = investigate before trusting section 7.

-- 0d. Hard stop if a required dependency is genuinely absent.
do $$
begin
  if not exists (
    select 1 from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'is_admin'
  ) then
    raise exception 'MISSING DEPENDENCY: public.is_admin() does not exist. Apply the earlier admin migration first.';
  end if;
  if to_regclass('public.artists') is null then
    raise exception 'MISSING DEPENDENCY: public.artists table does not exist.';
  end if;
  if to_regclass('public.posts') is null then
    raise exception 'MISSING DEPENDENCY: public.posts table does not exist.';
  end if;
  if to_regclass('public."Announcement"') is null then
    raise exception 'MISSING DEPENDENCY: public."Announcement" table does not exist.';
  end if;
  if to_regclass('public.likes') is null or to_regclass('public.comments') is null then
    raise exception 'MISSING DEPENDENCY: public.likes / public.comments tables do not exist.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. AUTHOR ATTRIBUTION  (root cause of "announcements appear as ZONÉ FAN")
--    The publisher is stored on the row instead of being guessed by the UI.
-- ---------------------------------------------------------------------

alter table public.posts
  add column if not exists author_id uuid,
  add column if not exists author_kind text,
  add column if not exists author_name text,
  add column if not exists author_avatar_url text,
  add column if not exists media_urls jsonb default '[]'::jsonb,
  add column if not exists media_type text;

alter table public."Announcement"
  add column if not exists author_id uuid,
  add column if not exists author_kind text,
  add column if not exists author_name text,
  add column if not exists author_avatar_url text;

-- Backfill ONLY rows that have no attribution yet, so a real publisher is
-- never overwritten. Existing announcements keep their text, dates and ids.
update public."Announcement"
   set author_kind = 'agency',
       author_name = 'CM ENTERTAINMENT'
 where author_kind is null;

update public.posts
   set author_kind = 'agency',
       author_name = 'CM ENTERTAINMENT'
 where author_kind is null
   and source_kind is not null;

-- ---------------------------------------------------------------------
-- 2. OFFICIAL ARTIST ACCOUNTS
--    One login per artist (PK on user_id) and one artist per login
--    (UNIQUE on artist_id), so cross-artist access is impossible at the
--    storage level, not just in the UI.
-- ---------------------------------------------------------------------

create table if not exists public.artist_accounts (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  artist_id  bigint not null references public.artists(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (artist_id)
);

alter table public.artist_accounts enable row level security;

drop policy if exists artist_accounts_read_own on public.artist_accounts;
create policy artist_accounts_read_own on public.artist_accounts
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists artist_accounts_admin_write on public.artist_accounts;
create policy artist_accounts_admin_write on public.artist_accounts
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Supabase's default privileges usually cover new tables; these grants make the
-- script correct on projects where default privileges were revoked. RLS above
-- still decides which rows are visible/writable, so this is not a loosening.
grant select, insert, update, delete on public.artist_accounts to authenticated;

-- ---------------------------------------------------------------------
-- 3. AUTHORIZATION HELPERS
--    SECURITY DEFINER avoids recursive RLS evaluation on artist_accounts.
-- ---------------------------------------------------------------------

create or replace function public.is_artist_account(target_artist_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.artist_accounts
     where user_id = auth.uid() and artist_id = target_artist_id
  );
$$;

create or replace function public.current_artist_id()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select artist_id from public.artist_accounts where user_id = auth.uid() limit 1;
$$;

-- ---------------------------------------------------------------------
-- 4. RLS POLICIES
-- ---------------------------------------------------------------------

-- 4a. Artists may only create/update/delete their OWN artist posts.
drop policy if exists posts_artist_insert on public.posts;
create policy posts_artist_insert on public.posts
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_artist_account(artist_id)
    and (author_id is null or author_id = auth.uid())
  );

drop policy if exists posts_artist_update on public.posts;
create policy posts_artist_update on public.posts
  for update to authenticated
  using (public.is_artist_account(artist_id) and user_id = auth.uid())
  with check (public.is_artist_account(artist_id) and user_id = auth.uid());

drop policy if exists posts_artist_delete on public.posts;
create policy posts_artist_delete on public.posts
  for delete to authenticated
  using (public.is_artist_account(artist_id) and user_id = auth.uid());

-- The pre-existing read policy only exposes status = 'published'. Without this,
-- an artist could save a draft and then never see it again.
drop policy if exists posts_artist_read_own on public.posts;
create policy posts_artist_read_own on public.posts
  for select to authenticated
  using (user_id = auth.uid() and public.is_artist_account(artist_id));

-- 4b. Only administrators may publish announcements, and the stored publisher
--     must be the authenticated administrator — never a fan account.
drop policy if exists announcements_admin_insert on public."Announcement";
create policy announcements_admin_insert on public."Announcement"
  for insert to authenticated
  with check (public.is_admin() and (author_id is null or author_id = auth.uid()));

drop policy if exists announcements_admin_update on public."Announcement";
create policy announcements_admin_update on public."Announcement"
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4c. Likes / comments: own rows only for writes, public read for counts.
alter table public.likes enable row level security;
alter table public.comments enable row level security;

drop policy if exists likes_own_write on public.likes;
create policy likes_own_write on public.likes
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists comments_own_write on public.comments;
create policy comments_own_write on public.comments
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists likes_public_read on public.likes;
create policy likes_public_read on public.likes
  for select to anon, authenticated
  using (true);

drop policy if exists comments_public_read on public.comments;
create policy comments_public_read on public.comments
  for select to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------
-- 5. STORAGE
--    The app uploads to bucket "media" and stores a long-lived signed URL,
--    so the bucket must exist. Creating it is skipped if it already exists
--    (its existing public/private setting is left untouched).
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('media', 'media', false)
on conflict (id) do nothing;

-- Artists write only inside media/artist-updates/<their-own-uid>/...
drop policy if exists media_artist_upload on storage.objects;
create policy media_artist_upload on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = 'artist-updates'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists media_artist_delete on storage.objects;
create policy media_artist_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = 'artist-updates'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

-- Reading their own uploads is required to mint the signed URL after upload.
-- Scoped to the caller's own folder, so it grants no access to anyone else.
drop policy if exists media_artist_read_own on storage.objects;
create policy media_artist_read_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'media'
    and (storage.foldername(name))[1] = 'artist-updates'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

-- ---------------------------------------------------------------------
-- 6. PROMOTIONS
-- ---------------------------------------------------------------------

create table if not exists public.promotions (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  subtitle    text,
  description text,
  kind        text not null default 'campaign',
  badge       text,
  image_url   text,
  link_url    text,
  cta_label   text,
  status      text not null default 'draft',
  priority    integer not null default 0,
  starts_at   timestamptz,
  ends_at     timestamptz,
  created_by  uuid,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'promotions_status_check') then
    alter table public.promotions
      add constraint promotions_status_check
      check (status in ('draft', 'published', 'archived'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'promotions_priority_check') then
    alter table public.promotions
      add constraint promotions_priority_check check (priority >= 0);
  end if;
end $$;

create index if not exists promotions_live_idx
  on public.promotions (status, priority desc, starts_at, ends_at);

create or replace function public.touch_promotions_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists promotions_touch_updated_at on public.promotions;
create trigger promotions_touch_updated_at
  before update on public.promotions
  for each row execute function public.touch_promotions_updated_at();

alter table public.promotions enable row level security;

-- Visitors read only published promotions inside their date window.
drop policy if exists promotions_public_read on public.promotions;
create policy promotions_public_read on public.promotions
  for select to anon, authenticated
  using (
    status = 'published'
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at >= now())
  );

-- Administrators also need drafts/archived rows. Postgres ORs permissive
-- SELECT policies, so this widens access for admins only.
drop policy if exists promotions_admin_read on public.promotions;
create policy promotions_admin_read on public.promotions
  for select to authenticated
  using (public.is_admin());

drop policy if exists promotions_admin_write on public.promotions;
create policy promotions_admin_write on public.promotions
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.promotions to anon, authenticated;
grant insert, update, delete on public.promotions to authenticated;

-- ---------------------------------------------------------------------
-- 7. LINK THE FOUR OFFICIAL LOGINS
--    Matches by e-mail (case-insensitive) and by artist name TOKEN, because
--    this project stores the members as "Seoha", "Jun kang", "Ryu kang",
--    "Raon kang" (slugs seoha, jun-kang, ryu-kang, raon-kang).
--    on conflict do nothing: an existing link is never overwritten and no
--    duplicate is created. Missing auth user => that row simply is not linked.
-- ---------------------------------------------------------------------

with links(email, artist_name) as (
  values
    ('seoha.zoneboy@gmail.com', 'SEOHA'),
    ('jun.zoneboy@gmail.com',   'JUN'),
    ('ryu.zoneboy@gmail.com',   'RYU'),
    ('raon.zoneboy@gmail.com',  'RAON')
)
insert into public.artist_accounts (user_id, artist_id)
select u.id, a.id
from links l
join auth.users u on lower(u.email) = lower(l.email)
join public.artists a
  on l.artist_name = any (
       string_to_array(
         upper(regexp_replace(
           coalesce(a.stage_name, a.name, '') || ' ' || coalesce(a.slug, ''),
           '[^A-Za-z]+', ' ', 'g')),
         ' ')
     )
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 8. VERIFICATION (read-only)
-- ---------------------------------------------------------------------

-- 8a. THE RESULT THAT MATTERS: one linked login per official artist.
--     linked_logins = 0  -> that address is not in Authentication yet.
--     linked_logins = 1  -> correctly linked.
--     logins shows WHICH address, so a wrong link is visible immediately.
with official(artist_name) as (
  values ('SEOHA'), ('JUN'), ('RYU'), ('RAON')
)
select
  coalesce(a.stage_name, a.name) as artist,
  count(aa.user_id)              as linked_logins,
  string_agg(u.email, ', ')      as logins
from public.artists a
join official o
  on o.artist_name = any (
       string_to_array(
         upper(regexp_replace(
           coalesce(a.stage_name, a.name, '') || ' ' || coalesce(a.slug, ''),
           '[^A-Za-z]+', ' ', 'g')),
         ' ')
     )
left join public.artist_accounts aa on aa.artist_id = a.id
left join auth.users u            on u.id = aa.user_id
group by 1
order by 1;

-- 8b. One-line summary.
with official(artist_name, email) as (
  values
    ('SEOHA', 'seoha.zoneboy@gmail.com'),
    ('JUN',   'jun.zoneboy@gmail.com'),
    ('RYU',   'ryu.zoneboy@gmail.com'),
    ('RAON',  'raon.zoneboy@gmail.com')
),
rows_ as (
  select o.artist_name,
         a.id  as artist_id,
         aa.user_id,
         u.email as linked_email,
         (select count(*) from auth.users au where lower(au.email) = lower(o.email)) as auth_user_count
  from official o
  left join public.artists a
    on o.artist_name = any (
         string_to_array(
           upper(regexp_replace(
             coalesce(a.stage_name, a.name, '') || ' ' || coalesce(a.slug, ''),
             '[^A-Za-z]+', ' ', 'g')),
           ' ')
       )
  left join public.artist_accounts aa on aa.artist_id = a.id
  left join auth.users u            on u.id = aa.user_id
)
select
  count(*)                                                             as artists_expected,
  count(artist_id)                                                     as artist_rows_found,
  count(user_id)                                                       as linked_logins,
  4 - count(user_id)                                                   as still_to_link,
  string_agg(case when user_id is null then artist_name end, ', ')      as unlinked_artists,
  sum(case when auth_user_count > 1 then 1 else 0 end)                 as duplicate_auth_emails
from rows_;

-- 8c. RLS is on and policies exist for every table this script touches.
select
  c.relname                        as table_name,
  c.relrowsecurity                 as rls_enabled,
  count(p.polname)                 as policy_count
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_policy p on p.polrelid = c.oid
where n.nspname = 'public'
  and c.relname in ('posts', 'Announcement', 'likes', 'comments',
                    'artist_accounts', 'promotions', 'artists')
group by c.relname, c.relrowsecurity
order by c.relname;

-- 8d. Every column the app reads/writes must exist.
select table_name, column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and (
    (table_name = 'posts' and column_name in
       ('author_id','author_kind','author_name','author_avatar_url',
        'media_urls','media_type','artist_id','status','user_id','source_kind'))
    or
    (table_name = 'Announcement' and column_name in
       ('author_id','author_kind','author_name','author_avatar_url'))
    or
    (table_name = 'artist_accounts' and column_name in ('user_id','artist_id','created_at'))
  )
order by table_name, column_name;

-- 8e. Announcements that are still unattributed (diagnostic only).
--     If this returns rows, review them; the corrective UPDATE is commented
--     out on purpose so nothing is rewritten without your decision.
select id, title, author_kind, author_name, author_id, created_at
from public."Announcement"
where author_kind is null
   or (author_kind <> 'agency' and author_name = 'ZONÉ FAN')
order by created_at desc;

-- Optional correction for rows the old bug mislabelled as ZONÉ FAN.
-- Uncomment ONLY after reviewing the rows returned above.
-- update public."Announcement"
--    set author_kind = 'agency', author_name = 'CM ENTERTAINMENT'
--  where author_kind <> 'agency' and author_name = 'ZONÉ FAN';

commit;

-- =====================================================================
-- After running: if 8a shows linked_logins = 0 for any member, that Gmail
-- address does not exist yet under Authentication -> Users. Create it there
-- ("Add user", tick "Auto Confirm User"), then run this file again — it is
-- safe to repeat and will only add the missing link.
-- =====================================================================
