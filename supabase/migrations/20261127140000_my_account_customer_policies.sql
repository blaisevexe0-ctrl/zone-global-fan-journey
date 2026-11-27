-- ZONÉ My Account system — customer own-record access.
-- Additive and idempotent: no table, column or existing row is deleted or recreated.

-- 1. Profiles: customers can read their own profile row (public read already exists) and keep own update.
DROP POLICY IF EXISTS profiles_own_read ON public.profiles;
CREATE POLICY profiles_own_read ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());

-- 2. Ticket reservations: a customer sees the reservations linked to their account,
--    plus reservations made with their verified email before accounts were linked.
DROP POLICY IF EXISTS ticket_orders_own_read ON public.ticket_orders;
CREATE POLICY ticket_orders_own_read ON public.ticket_orders FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR (
    coalesce(auth.jwt() ->> 'email', '') <> ''
    AND lower(coalesce(customer_email, '')) = lower(auth.jwt() ->> 'email')
  )
);

-- 3. Merchandise orders: own rows, and guest orders placed with the same verified email.
DROP POLICY IF EXISTS porders_own_email_read ON public.product_orders;
CREATE POLICY porders_own_email_read ON public.product_orders FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR (
    coalesce(auth.jwt() ->> 'email', '') <> ''
    AND lower(coalesce(shipping ->> 'email', '')) = lower(auth.jwt() ->> 'email')
  )
);

-- 4. Membership: own application and own active membership record.
DROP POLICY IF EXISTS mapp_own_read ON public.membership_applications;
CREATE POLICY mapp_own_read ON public.membership_applications FOR SELECT TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS memberships_own_read ON public.memberships;
CREATE POLICY memberships_own_read ON public.memberships FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- 5. Notifications: own notifications only, and marking them read.
DROP POLICY IF EXISTS notifications_own_read ON public.notifications;
CREATE POLICY notifications_own_read ON public.notifications FOR SELECT TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS notifications_own_update ON public.notifications;
CREATE POLICY notifications_own_update ON public.notifications FOR UPDATE TO authenticated
USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- 6. Saved events (fanclub watchlist): own rows.
DROP POLICY IF EXISTS saved_events_own_all ON public.saved_events;
CREATE POLICY saved_events_own_all ON public.saved_events FOR ALL TO authenticated
USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- 7. Support messages: own thread.
DROP POLICY IF EXISTS contact_messages_own_read ON public.contact_messages;
CREATE POLICY contact_messages_own_read ON public.contact_messages FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- 8. Avatars: customers upload only into their own folder (avatars/<user-id>/...).
DROP POLICY IF EXISTS media_avatars_read ON storage.objects;
CREATE POLICY media_avatars_read ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'media' AND (storage.foldername(name))[1] = 'avatars');

DROP POLICY IF EXISTS media_avatars_write ON storage.objects;
CREATE POLICY media_avatars_write ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'media'
  AND (storage.foldername(name))[1] = 'avatars'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

DROP POLICY IF EXISTS media_avatars_update ON storage.objects;
CREATE POLICY media_avatars_update ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'media'
  AND (storage.foldername(name))[1] = 'avatars'
  AND (storage.foldername(name))[2] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'media'
  AND (storage.foldername(name))[1] = 'avatars'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

-- 9. Never let a customer promote themselves: profiles.role stays admin-controlled.
CREATE OR REPLACE FUNCTION public.guard_profile_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
    NEW.role := OLD.role;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_role ON public.profiles;
CREATE TRIGGER profiles_guard_role
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role();
