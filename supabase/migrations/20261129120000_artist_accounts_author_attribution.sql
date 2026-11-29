-- CM ENTERTAINMENT — author attribution, official artist accounts and RLS.
-- Additive and idempotent: no table, row or column is dropped, and existing rows keep their ids.

/* ------------------------------------------------------------------ *
 * 1. Author attribution (fixes "announcements appear as ZONÉ FAN")
 * ------------------------------------------------------------------ */

ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS author_id uuid,
  ADD COLUMN IF NOT EXISTS author_kind text,
  ADD COLUMN IF NOT EXISTS author_name text,
  ADD COLUMN IF NOT EXISTS author_avatar_url text,
  ADD COLUMN IF NOT EXISTS media_urls jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS media_type text;

ALTER TABLE public."Announcement"
  ADD COLUMN IF NOT EXISTS author_id uuid,
  ADD COLUMN IF NOT EXISTS author_kind text,
  ADD COLUMN IF NOT EXISTS author_name text,
  ADD COLUMN IF NOT EXISTS author_avatar_url text;

-- Backfill only rows with no attribution yet, so real publishers are never overwritten.
UPDATE public."Announcement"
   SET author_kind = 'agency',
       author_name = 'CM ENTERTAINMENT'
 WHERE author_kind IS NULL;

UPDATE public.posts
   SET author_kind = 'agency',
       author_name = 'CM ENTERTAINMENT'
 WHERE author_kind IS NULL
   AND source_kind IS NOT NULL;

/* ------------------------------------------------------------------ *
 * 2. Official artist accounts
 * ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS public.artist_accounts (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  artist_id bigint NOT NULL REFERENCES public.artists(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (artist_id)
);

ALTER TABLE public.artist_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS artist_accounts_read_own ON public.artist_accounts;
CREATE POLICY artist_accounts_read_own ON public.artist_accounts
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS artist_accounts_admin_write ON public.artist_accounts;
CREATE POLICY artist_accounts_admin_write ON public.artist_accounts
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

/* ------------------------------------------------------------------ *
 * 3. Authorization helpers
 * ------------------------------------------------------------------ */

-- SECURITY DEFINER avoids recursive RLS evaluation on artist_accounts.
CREATE OR REPLACE FUNCTION public.is_artist_account(target_artist_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.artist_accounts
     WHERE user_id = auth.uid() AND artist_id = target_artist_id
  );
$$;

CREATE OR REPLACE FUNCTION public.current_artist_id()
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT artist_id FROM public.artist_accounts WHERE user_id = auth.uid() LIMIT 1;
$$;

/* ------------------------------------------------------------------ *
 * 4. posts policies — artists manage only their own artist posts
 * ------------------------------------------------------------------ */

DROP POLICY IF EXISTS posts_artist_insert ON public.posts;
CREATE POLICY posts_artist_insert ON public.posts
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.is_artist_account(artist_id)
    AND (author_id IS NULL OR author_id = auth.uid())
  );

DROP POLICY IF EXISTS posts_artist_update ON public.posts;
CREATE POLICY posts_artist_update ON public.posts
  FOR UPDATE TO authenticated
  USING (public.is_artist_account(artist_id) AND user_id = auth.uid())
  WITH CHECK (public.is_artist_account(artist_id) AND user_id = auth.uid());

DROP POLICY IF EXISTS posts_artist_delete ON public.posts;
CREATE POLICY posts_artist_delete ON public.posts
  FOR DELETE TO authenticated
  USING (public.is_artist_account(artist_id) AND user_id = auth.uid());

-- The existing posts_read policy only exposes rows whose status is 'published'.
-- Without this, an artist could save a draft but never see it again, so drafts
-- and the posting history in the artist studio would appear to vanish.
DROP POLICY IF EXISTS posts_artist_read_own ON public.posts;
CREATE POLICY posts_artist_read_own ON public.posts
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND public.is_artist_account(artist_id));

-- Existing announcements may only be written by administrators, and the stored
-- publisher must be the authenticated administrator.
DROP POLICY IF EXISTS announcements_admin_insert ON public."Announcement";
CREATE POLICY announcements_admin_insert ON public."Announcement"
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() AND (author_id IS NULL OR author_id = auth.uid()));

DROP POLICY IF EXISTS announcements_admin_update ON public."Announcement";
CREATE POLICY announcements_admin_update ON public."Announcement"
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

/* ------------------------------------------------------------------ *
 * 5. likes / comments: authenticated users, own rows only
 * ------------------------------------------------------------------ */

ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS likes_own_write ON public.likes;
CREATE POLICY likes_own_write ON public.likes
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS comments_own_write ON public.comments;
CREATE POLICY comments_own_write ON public.comments
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Likes and comments are public reading material: the community feed and the
-- homepage LATEST ARTIST UPDATES section render like counts and comment
-- threads for visitors who are not signed in. Without these read policies the
-- owner-only rules above would hide every other person's likes and comments
-- as soon as RLS is enabled on these two tables.
DROP POLICY IF EXISTS likes_public_read ON public.likes;
CREATE POLICY likes_public_read ON public.likes
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS comments_public_read ON public.comments;
CREATE POLICY comments_public_read ON public.comments
  FOR SELECT TO anon, authenticated
  USING (true);

/* ------------------------------------------------------------------ *
 * 6. Storage: artists upload into their own folder only
 * ------------------------------------------------------------------ */

DROP POLICY IF EXISTS media_artist_upload ON storage.objects;
CREATE POLICY media_artist_upload ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'artist-updates'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

DROP POLICY IF EXISTS media_artist_delete ON storage.objects;
CREATE POLICY media_artist_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'artist-updates'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );
