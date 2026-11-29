-- CM ENTERTAINMENT — link an existing auth user to an official ZONÉ BOY artist account.
--
-- Run this AFTER supabase/migrations/20261129120000_artist_accounts_author_attribution.sql.
-- It is additive and idempotent: it never deletes, never updates existing posts, and
-- running it twice creates no duplicate links.
--
-- Prerequisite: the four logins must exist first in
--   Supabase Dashboard -> Authentication -> Users -> "Add user"
-- (SEOHA, JUN, RYU, RAON). Use a real mailbox or "Auto Confirm User" so they can sign in.
--
-- Then replace the placeholder e-mails in step 2 with the addresses you created.

/* ------------------------------------------------------------------ *
 * 1. Check the current state: which official artists are linked yet?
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
 *    Change only the e-mail strings. Nothing is deleted; re-running is safe.
 * ------------------------------------------------------------------ */
with links(email, artist_name) as (
  values
    ('seoha@example.com', 'SEOHA'),
    ('jun@example.com',   'JUN'),
    ('ryu@example.com',   'RYU'),
    ('raon@example.com',  'RAON')
)
insert into public.artist_accounts (user_id, artist_id)
select u.id, a.id
from links l
join auth.users u      on lower(u.email) = lower(l.email)
join public.artists a  on upper(coalesce(a.stage_name, a.name, '')) = l.artist_name
on conflict do nothing;

/* ------------------------------------------------------------------ *
 * 3. Verify: every official artist should now show a linked_login,
 *    and no artist row may be linked to more than one login
 *    (artist_accounts has UNIQUE(artist_id), so the database enforces it).
 * ------------------------------------------------------------------ */
select
  coalesce(a.stage_name, a.name) as artist,
  count(aa.user_id)              as linked_logins
from public.artists a
left join public.artist_accounts aa on aa.artist_id = a.id
where upper(coalesce(a.stage_name, a.name, '')) in ('SEOHA', 'JUN', 'RYU', 'RAON')
group by 1
order by 1;
