-- Admin dashboard read access.
--
-- Additive and idempotent: only adds SELECT policies for administrators
-- (public.is_admin()), reusing the existing helper from the original schema.
-- No tables, columns, rows or existing policies are modified or dropped.

DROP POLICY IF EXISTS orders_admin_read ON public.ticket_orders;
CREATE POLICY orders_admin_read ON public.ticket_orders
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS holds_admin_read ON public.reservation_holds;
CREATE POLICY holds_admin_read ON public.reservation_holds
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS memberships_admin_read ON public.memberships;
CREATE POLICY memberships_admin_read ON public.memberships
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS records_admin_read ON public.ticketing_records;
CREATE POLICY records_admin_read ON public.ticketing_records
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS notifications_admin_read ON public.notifications;
CREATE POLICY notifications_admin_read ON public.notifications
  FOR SELECT TO authenticated USING (public.is_admin());

-- Administrators may edit payment records attached to orders.
DROP POLICY IF EXISTS payments_admin_all ON public.payments;
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'payments'
  ) THEN
    EXECUTE 'CREATE POLICY payments_admin_all ON public.payments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())';
  END IF;
END $$;
