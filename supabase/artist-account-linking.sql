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

/* ------------------------------------------------------------------ *
 * 0. Readiness check: login exists?  artist row exists?
 * ------------------------------------------------------------------ */
with official(email, artist_name) as (
  values
    ('seoha.zoneboy@gmail.com', 'SEOHA'),
    ('jun.zoneboy@gmail.com',   'JUN'),
    ('ryu.zoneboy@gmail.com',   'RYU'),
    ('raon.zoneboy@gmail.com',  'RAON')
)
select
  o.artist_name                                                        as artist,
  o.email                                                              as login_email,
  exists (select 1 from auth.users u
          where lower(u.email) = lower(o.email))                       as login_exists,
  exists (select 1 from public.artists a
          where upper(coalesce(a.stage_name, a.name, '')) = o.artist_name)
                                                                       as artist_row_exists
from official o
order by o.artist_name;

/* ------------------------------------------------------------------ *
 * 1. Current state: which official artists are linked already?
 * ------------------------------------------------------------------ */
select
  a.id                                            as artist_id,
  coalesce(a.stage_name, a.name)                  as artist,
  u.email                                         as linked_login,
  aa.created_at                                   as linked_since
from public.artists a
left join public.artist_accounts aa on aa.artist_id = a.id
left join auth.users u            on u.id = aa.user_id
where upper(coalesce(a.stage_name, a.name, '')) in ('SEOHA', 'JUN', 'RYU', 'RAON')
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
join auth.users u      on lower(u.email) = lower(l.email)
join public.artists a  on upper(coalesce(a.stage_name, a.name, '')) = l.artist_name
on conflict do nothing;

/* ------------------------------------------------------------------ *
 * 3. Verify: each official artist must show exactly one linked login.
 *    A count of 0 means that address does not exist in Authentication
 *    -> Users yet (see step 0), or the artist row uses another name.
 * ------------------------------------------------------------------ */
select
  coalesce(a.stage_name, a.name) as artist,
  count(aa.user_id)              as linked_logins,
  string_agg(u.email, ', ')      as logins
from public.artists a
left join public.artist_accounts aa on aa.artist_id = a.id
left join auth.users u            on u.id = aa.user_id
where upper(coalesce(a.stage_name, a.name, '')) in ('SEOHA', 'JUN', 'RYU', 'RAON')
group by 1
order by 1;
