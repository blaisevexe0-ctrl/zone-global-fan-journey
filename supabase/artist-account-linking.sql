-- CM ENTERTAINMENT — link an existing auth user to an official ZONÉ BOY artist account.
--
-- Run this AFTER supabase/migrations/20261129120000_artist_accounts_author_attribution.sql.
-- It is additive and idempotent: nothing is removed, no existing post is touched, and
-- running it twice creates no duplicate links (artist_accounts has UNIQUE(user_id)
-- and UNIQUE(artist_id), so one login maps to exactly one artist and back).
--
-- The four official logins:
--   SEOHA -> seoha.zoneboy@gmail.com
--   JUN   -> jun.zoneboy@gmail.com
--   RYU   -> ryu.zoneboy@gmail.com
--   RAON  -> raon.zoneboy@gmail.com
--
-- Step 0 tells you which of those logins already exist under
-- Authentication -> Users. Create only the missing ones there ("Add user" with
-- "Auto Confirm User" so they can sign in straight away) and never add a second
-- copy of an address that already exists. Then run steps 1-3 in the SQL editor.
--
-- NOTE ON NAMES: this project stores the members as "Seoha", "Jun kang",
-- "Ryu kang" and "Raon kang" (slugs seoha, jun-kang, ryu-kang, raon-kang).
-- Matching therefore compares name *tokens*, exactly like the website does,
-- instead of requiring the stage name to equal "JUN" literally.
--
-- RECOMMENDED: run supabase/consolidated-supabase-setup.sql instead of this
-- file. It contains everything here plus the migrations, the storage bucket
-- check and the verification queries, in one ordered, single-transaction
-- script. This file is kept as the focused linking-only script.

/* ------------------------------------------------------------------ *
 * 0. Readiness check: login exists?  artist row exists?
 * ------------------------------------------------------------------ */
with official(email, artist_name) as (
  values
    ('seoha.zoneboy@gmail.com', 'SEOHA'),
    ('jun.zoneboy@gmail.com',   'JUN'),
    ('ryu.zoneboy@gmail.com',   'RYU'),
    ('raon.zoneboy@gmail.com',  'RAON')
),
matched as (
  select o.email, o.artist_name, a.id as artist_id
  from official o
  join public.artists a
    on o.artist_name = any (
         string_to_array(
           upper(regexp_replace(
             coalesce(a.stage_name, a.name, '') || ' ' || coalesce(a.slug, ''),
             '[^A-Za-z]+', ' ', 'g')),
           ' ')
       )
)
select
  o.artist_name                                                         as artist,
  o.email                                                               as login_email,
  exists (select 1 from auth.users u
          where lower(u.email) = lower(o.email))                        as login_exists,
  (m.artist_id is not null)                                             as artist_row_exists
from official o
left join matched m on m.email = o.email
order by o.artist_name;

/* ------------------------------------------------------------------ *
 * 1. Current state: which official artists are linked already?
 * ------------------------------------------------------------------ */
with official(artist_name) as (
  values ('SEOHA'), ('JUN'), ('RYU'), ('RAON')
)
select
  a.id                                            as artist_id,
  coalesce(a.stage_name, a.name)                  as artist,
  u.email                                         as linked_login,
  aa.created_at                                   as linked_since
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
order by a.sort_order nulls last, a.id;

/* ------------------------------------------------------------------ *
 * 2. Link the four logins to their artist rows.
 *    Change only the e-mail strings. Re-running is safe.
 * ------------------------------------------------------------------ */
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

/* ------------------------------------------------------------------ *
 * 2b. Mismatch guard (read-only): an official artist that is already linked
 *     to an address which is NOT its official login. Expect ZERO rows.
 *     Rows here mean someone linked the wrong account; fix it deliberately
 *     (this script never overwrites an existing link).
 * ------------------------------------------------------------------ */
with official(email, artist_name) as (
  values
    ('seoha.zoneboy@gmail.com', 'SEOHA'),
    ('jun.zoneboy@gmail.com',   'JUN'),
    ('ryu.zoneboy@gmail.com',   'RYU'),
    ('raon.zoneboy@gmail.com',  'RAON')
)
select
  coalesce(a.stage_name, a.name) as artist,
  u.email                        as currently_linked_login,
  o.email                        as should_be_linked_login
from official o
join public.artists a
  on o.artist_name = any (
       string_to_array(
         upper(regexp_replace(
           coalesce(a.stage_name, a.name, '') || ' ' || coalesce(a.slug, ''),
           '[^A-Za-z]+', ' ', 'g')),
         ' ')
     )
join public.artist_accounts aa on aa.artist_id = a.id
join auth.users u             on u.id = aa.user_id
where lower(u.email) <> lower(o.email)
order by 1;

/* ------------------------------------------------------------------ *
 * 3. Verify: each official artist must show exactly one linked login.
 *    A count of 0 means that address does not exist in Authentication
 *    -> Users yet (see step 0).
 * ------------------------------------------------------------------ */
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
