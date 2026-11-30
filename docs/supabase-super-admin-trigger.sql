-- MANUAL REVIEW ONLY. Do not apply without reviewing the existing auth.users triggers and role records.
-- This script attaches the existing allowlist assignment to auth.users, revokes client role writes,
-- backfills confirmed allowlisted accounts, and revokes allowlist-derived roles when an allowlisted
-- account changes away from that email or loses confirmation. It does not change content records.
-- Existing user_roles has no role provenance column, so revocation is limited to the hard-coded
-- allowlisted identities and needs approval if those users can also receive manually assigned roles.

BEGIN;

CREATE OR REPLACE FUNCTION public.assign_ticketing_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  old_email text := lower(coalesce(OLD.email, ''));
  new_email text := lower(coalesce(NEW.email, ''));
  is_confirmed boolean := NEW.email_confirmed_at IS NOT NULL;
BEGIN
  -- On identity change/deconfirmation, remove role rows previously granted to these
  -- specifically allowlisted identities. No other user role rows are touched.
  IF TG_OP = 'UPDATE'
     AND (OLD.email IS DISTINCT FROM NEW.email
          OR (OLD.email_confirmed_at IS NOT NULL AND NEW.email_confirmed_at IS NULL)) THEN
    IF old_email = 'blaisevexe0@gmail.com'
       AND (new_email <> 'blaisevexe0@gmail.com' OR NOT is_confirmed) THEN
      DELETE FROM public.user_roles
      WHERE user_id = NEW.id AND role = 'super_admin';
    END IF;

    IF old_email IN ('vicolejado@gmail.com', 'blaisevexe0@gmail.com')
       AND (new_email NOT IN ('vicolejado@gmail.com', 'blaisevexe0@gmail.com') OR NOT is_confirmed) THEN
      DELETE FROM public.user_roles
      WHERE user_id = NEW.id AND role = 'admin';
    END IF;
  END IF;

  IF new_email IN ('vicolejado@gmail.com', 'blaisevexe0@gmail.com') AND is_confirmed THEN
    INSERT INTO public.user_roles(user_id, role)
    VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  IF new_email = 'blaisevexe0@gmail.com' AND is_confirmed THEN
    INSERT INTO public.user_roles(user_id, role)
    VALUES (NEW.id, 'super_admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  INSERT INTO public.profiles(id, full_name, avatar_url)
  VALUES (
    NEW.id,
    coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.assign_ticketing_admin() FROM PUBLIC, anon, authenticated;

-- Keep the existing administrator-only SELECT path; remove client-side role writes.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
ON TABLE public.user_roles
FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.user_roles TO authenticated;

-- Only this migration-owned trigger is replaced. Inspect other auth.users triggers first.
DROP TRIGGER IF EXISTS zone_assign_ticketing_admin_on_auth_user_change ON auth.users;
CREATE TRIGGER zone_assign_ticketing_admin_on_auth_user_change
AFTER INSERT OR UPDATE OF email, email_confirmed_at
ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.assign_ticketing_admin();

-- Idempotent backfill for confirmed accounts in the pre-existing allowlist.
INSERT INTO public.user_roles(user_id, role)
SELECT id, 'admin'
FROM auth.users
WHERE lower(coalesce(email, '')) IN ('vicolejado@gmail.com', 'blaisevexe0@gmail.com')
  AND email_confirmed_at IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO public.user_roles(user_id, role)
SELECT id, 'super_admin'
FROM auth.users
WHERE lower(coalesce(email, '')) = 'blaisevexe0@gmail.com'
  AND email_confirmed_at IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

COMMIT;
