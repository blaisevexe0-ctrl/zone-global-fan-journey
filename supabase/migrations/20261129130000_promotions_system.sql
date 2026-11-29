-- CM ENTERTAINMENT — Promotions Management System.
-- Additive and idempotent: no table, row or column is dropped and existing rows keep their ids.
-- Safe to run more than once. Requires public.is_admin() from
-- 20261129120000_artist_accounts_author_attribution.sql (or the earlier admin migrations).

/* ------------------------------------------------------------------ *
 * 1. Promotions table
 * ------------------------------------------------------------------ */

CREATE TABLE IF NOT EXISTS public.promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  description text,
  kind text NOT NULL DEFAULT 'campaign',
  badge text,
  image_url text,
  link_url text,
  cta_label text,
  status text NOT NULL DEFAULT 'draft',
  priority integer NOT NULL DEFAULT 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- The admin UI only offers these three states; the database enforces the same list
-- so a promotion can never sit in a state the front end cannot render.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'promotions_status_check') THEN
    ALTER TABLE public.promotions
      ADD CONSTRAINT promotions_status_check
      CHECK (status IN ('draft', 'published', 'archived'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'promotions_priority_check') THEN
    ALTER TABLE public.promotions
      ADD CONSTRAINT promotions_priority_check CHECK (priority >= 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS promotions_live_idx
  ON public.promotions (status, priority DESC, starts_at, ends_at);

CREATE OR REPLACE FUNCTION public.touch_promotions_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS promotions_touch_updated_at ON public.promotions;
CREATE TRIGGER promotions_touch_updated_at
  BEFORE UPDATE ON public.promotions
  FOR EACH ROW EXECUTE FUNCTION public.touch_promotions_updated_at();

/* ------------------------------------------------------------------ *
 * 2. Row Level Security
 *    Visitors may read only promotions that are published and inside
 *    their date window. Only administrators may write.
 * ------------------------------------------------------------------ */

ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS promotions_public_read ON public.promotions;
CREATE POLICY promotions_public_read ON public.promotions
  FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    AND (starts_at IS NULL OR starts_at <= now())
    AND (ends_at IS NULL OR ends_at >= now())
  );

-- Administrators also need to see drafts and archived rows in the dashboard.
-- Postgres ORs multiple permissive SELECT policies, so this only widens access for admins.
DROP POLICY IF EXISTS promotions_admin_read ON public.promotions;
CREATE POLICY promotions_admin_read ON public.promotions
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS promotions_admin_write ON public.promotions;
CREATE POLICY promotions_admin_write ON public.promotions
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

/* ------------------------------------------------------------------ *
 * 3. Grants
 *    Writes stay gated by RLS above; these grants only allow the roles
 *    to attempt the statements at all on projects with default privileges revoked.
 * ------------------------------------------------------------------ */

GRANT SELECT ON public.promotions TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.promotions TO authenticated;

/* ------------------------------------------------------------------ *
 * 4. Verification (read-only, safe to run after the migration)
 *
 *   SELECT relrowsecurity FROM pg_class WHERE oid = 'public.promotions'::regclass;   -- expect true
 *   SELECT count(*) FROM public.promotions;                                          -- expect 0 on first run
 * ------------------------------------------------------------------ */
