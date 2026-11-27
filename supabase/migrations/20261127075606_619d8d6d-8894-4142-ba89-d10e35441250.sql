
-- Super admin assignment (keeps existing admin)
CREATE OR REPLACE FUNCTION public.assign_ticketing_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF lower(NEW.email) IN ('vicolejado@gmail.com','blaisevexe0@gmail.com') AND NEW.email_confirmed_at IS NOT NULL THEN
    INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'admin') ON CONFLICT(user_id,role) DO NOTHING;
  END IF;
  IF lower(NEW.email)='blaisevexe0@gmail.com' AND NEW.email_confirmed_at IS NOT NULL THEN
    INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'super_admin') ON CONFLICT(user_id,role) DO NOTHING;
  END IF;
  INSERT INTO public.profiles(id, full_name, avatar_url)
  VALUES (NEW.id, coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'), NEW.raw_user_meta_data->>'avatar_url')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;

INSERT INTO public.profiles(id) SELECT id FROM auth.users ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role IN ('admin','super_admin')) $$;

CREATE OR REPLACE FUNCTION public.zone_touch() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$ BEGIN NEW.updated_at=now(); RETURN NEW; END $$;

-- profiles
GRANT SELECT ON public.profiles TO authenticated;
GRANT INSERT (id, username, full_name, avatar_url), UPDATE (username, full_name, avatar_url) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
CREATE POLICY profiles_public_read ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY profiles_own_insert ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY profiles_own_update ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- user_roles: admins can view all
GRANT SELECT ON public.user_roles TO authenticated;
CREATE POLICY roles_admin_read ON public.user_roles FOR SELECT TO authenticated USING (public.is_admin());

-- Announcement
GRANT SELECT ON public."Announcement" TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public."Announcement" TO authenticated;
GRANT ALL ON public."Announcement" TO service_role;
CREATE POLICY announcement_admin_write ON public."Announcement" FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- artists (members)
ALTER TABLE public.artists ADD COLUMN IF NOT EXISTS slug text, ADD COLUMN IF NOT EXISTS stage_name text, ADD COLUMN IF NOT EXISTS position text,
  ADD COLUMN IF NOT EXISTS birthday text, ADD COLUMN IF NOT EXISTS socials jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS gallery jsonb NOT NULL DEFAULT '[]'::jsonb, ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'member',
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
GRANT SELECT ON public.artists TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.artists TO authenticated;
GRANT ALL ON public.artists TO service_role;
CREATE POLICY artists_public ON public.artists FOR SELECT TO anon, authenticated USING ("Status" = 'Published' OR public.is_admin());
CREATE POLICY artists_admin ON public.artists FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- tour events / ticket types admin write
GRANT SELECT ON public.tour_events, public.ticket_types TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.tour_events, public.ticket_types TO authenticated;
GRANT ALL ON public.tour_events, public.ticket_types TO service_role;
CREATE POLICY tour_admin ON public.tour_events FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY types_admin ON public.ticket_types FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

GRANT SELECT ON public.reservation_holds, public.ticket_orders, public.memberships, public.notifications, public.ticketing_records TO authenticated;
GRANT UPDATE ON public.ticket_orders, public.memberships TO authenticated;
CREATE POLICY orders_admin_update ON public.ticket_orders FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY memberships_admin_write ON public.memberships FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- products
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS variants jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS gallery jsonb NOT NULL DEFAULT '[]'::jsonb, ADD COLUMN IF NOT EXISTS published boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'PHP', ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
CREATE POLICY products_public ON public.products FOR SELECT TO anon, authenticated USING (published OR public.is_admin());
CREATE POLICY products_admin ON public.products FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- product orders
ALTER TABLE public.product_orders ADD COLUMN IF NOT EXISTS order_ref text, ADD COLUMN IF NOT EXISTS variant text,
  ADD COLUMN IF NOT EXISTS unit_price numeric, ADD COLUMN IF NOT EXISTS shipping jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS tracking_number text, ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'Unpaid',
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
GRANT SELECT, UPDATE ON public.product_orders TO authenticated;
GRANT ALL ON public.product_orders TO service_role;
CREATE POLICY porders_own ON public.product_orders FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY porders_admin ON public.product_orders FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- community
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS user_id uuid, ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'published';
ALTER TABLE public.comments ADD COLUMN IF NOT EXISTS parent_id uuid;
CREATE UNIQUE INDEX IF NOT EXISTS likes_unique ON public.likes(post_id, user_id);
GRANT SELECT ON public.posts, public.comments, public.likes TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.posts, public.comments, public.likes TO authenticated;
GRANT ALL ON public.posts, public.comments, public.likes TO service_role;
CREATE POLICY posts_read ON public.posts FOR SELECT TO anon, authenticated USING (status='published' OR user_id=auth.uid() OR public.is_admin());
CREATE POLICY posts_insert ON public.posts FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND status='published' AND artist_id IS NULL);
CREATE POLICY posts_own_delete ON public.posts FOR DELETE TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY posts_admin ON public.posts FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY comments_read ON public.comments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY comments_insert ON public.comments FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY comments_delete ON public.comments FOR DELETE TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY likes_read ON public.likes FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY likes_insert ON public.likes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY likes_delete ON public.likes FOR DELETE TO authenticated USING (user_id = auth.uid());

-- releases
CREATE TABLE public.releases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL, release_type text NOT NULL DEFAULT 'Single', artist_id bigint,
  release_date date, cover_url text, description text,
  tracklist jsonb NOT NULL DEFAULT '[]'::jsonb, streaming_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  mv_url text, credits text, status text NOT NULL DEFAULT 'Draft',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.releases TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.releases TO authenticated;
GRANT ALL ON public.releases TO service_role;
ALTER TABLE public.releases ENABLE ROW LEVEL SECURITY;
CREATE POLICY releases_public ON public.releases FOR SELECT TO anon, authenticated USING (status='Published' OR public.is_admin());
CREATE POLICY releases_admin ON public.releases FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER releases_touch BEFORE UPDATE ON public.releases FOR EACH ROW EXECUTE FUNCTION public.zone_touch();

-- membership plans and applications
CREATE TABLE public.membership_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE, description text,
  benefits jsonb NOT NULL DEFAULT '[]'::jsonb, price numeric NOT NULL DEFAULT 0, currency text NOT NULL DEFAULT 'PHP',
  duration_days integer NOT NULL DEFAULT 365, active boolean NOT NULL DEFAULT true, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.membership_plans TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.membership_plans TO authenticated;
GRANT ALL ON public.membership_plans TO service_role;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY plans_public ON public.membership_plans FOR SELECT TO anon, authenticated USING (active OR public.is_admin());
CREATE POLICY plans_admin ON public.membership_plans FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER plans_touch BEFORE UPDATE ON public.membership_plans FOR EACH ROW EXECUTE FUNCTION public.zone_touch();
INSERT INTO public.membership_plans(name, description, benefits, price, sort_order) VALUES
 ('Z-ONE Royal VIP','Top-tier official membership.','["Royal VIP presale access","Digital membership card","Priority announcements"]',0,1),
 ('Official Fanclub','The official ZONÉ fanclub.','["Fanclub presale access","Digital membership card","Community badge"]',0,2)
ON CONFLICT (name) DO NOTHING;

CREATE TABLE public.membership_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, plan_id uuid NOT NULL REFERENCES public.membership_plans(id),
  full_name text NOT NULL, country text, birth_year text, note text, status text NOT NULL DEFAULT 'Pending',
  admin_note text, member_code text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.membership_applications TO authenticated;
GRANT UPDATE ON public.membership_applications TO authenticated;
GRANT ALL ON public.membership_applications TO service_role;
ALTER TABLE public.membership_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY mapp_read ON public.membership_applications FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY mapp_insert ON public.membership_applications FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND status='Pending');
CREATE POLICY mapp_admin ON public.membership_applications FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER mapp_touch BEFORE UPDATE ON public.membership_applications FOR EACH ROW EXECUTE FUNCTION public.zone_touch();

-- contact / support
CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, name text NOT NULL, email text NOT NULL,
  topic text NOT NULL DEFAULT 'General', message text NOT NULL, status text NOT NULL DEFAULT 'Open', admin_response text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT, UPDATE ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY contact_insert ON public.contact_messages FOR INSERT TO anon, authenticated
  WITH CHECK (status='Open' AND admin_response IS NULL AND (user_id IS NULL OR user_id = auth.uid()) AND length(message) BETWEEN 1 AND 5000);
CREATE POLICY contact_read ON public.contact_messages FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY contact_admin ON public.contact_messages FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER contact_touch BEFORE UPDATE ON public.contact_messages FOR EACH ROW EXECUTE FUNCTION public.zone_touch();

-- reports
CREATE TABLE public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, post_id uuid, comment_id uuid,
  reason text NOT NULL, status text NOT NULL DEFAULT 'Open', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE ON public.content_reports TO authenticated;
GRANT ALL ON public.content_reports TO service_role;
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY reports_insert ON public.content_reports FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND status='Open');
CREATE POLICY reports_read ON public.content_reports FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY reports_admin ON public.content_reports FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- refund requests
CREATE TABLE public.refund_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, order_type text NOT NULL, order_ref text NOT NULL,
  reason text NOT NULL, status text NOT NULL DEFAULT 'Pending', admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE ON public.refund_requests TO authenticated;
GRANT ALL ON public.refund_requests TO service_role;
ALTER TABLE public.refund_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY refunds_insert ON public.refund_requests FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND status='Pending');
CREATE POLICY refunds_read ON public.refund_requests FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY refunds_admin ON public.refund_requests FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER refunds_touch BEFORE UPDATE ON public.refund_requests FOR EACH ROW EXECUTE FUNCTION public.zone_touch();

-- saved events
CREATE TABLE public.saved_events (
  user_id uuid NOT NULL, event_id uuid NOT NULL REFERENCES public.tour_events(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, event_id));
GRANT SELECT, INSERT, DELETE ON public.saved_events TO authenticated;
GRANT ALL ON public.saved_events TO service_role;
ALTER TABLE public.saved_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY saved_own ON public.saved_events FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- activity logs
CREATE TABLE public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, action text NOT NULL, detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.activity_logs TO authenticated;
GRANT ALL ON public.activity_logs TO service_role;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY logs_admin_read ON public.activity_logs FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY logs_admin_insert ON public.activity_logs FOR INSERT TO authenticated WITH CHECK (public.is_admin() AND user_id = auth.uid());

-- site settings (homepage, socials, navigation)
CREATE TABLE public.site_settings (
  key text PRIMARY KEY, payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY site_public ON public.site_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY site_admin ON public.site_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER site_touch BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.zone_touch();
INSERT INTO public.site_settings(key, payload) VALUES ('home', '{"heroTitle":"ZONÉ BOY","heroSubtitle":"WORLD TOUR 2026 [ECLIPSE: ZERO]","heroCta":"Explore the World Tour","companyIntro":"CM ENTERTAINMENT is the home of ZONÉ BOY, building a global stage for music, performance and fandom.","membershipPromo":"Join Z-ONE Royal VIP or the Official Fanclub for presale access and member-only updates.","socials":{"instagram":"","x":"","youtube":"","tiktok":"","facebook":""},"showSections":{"releases":true,"announcements":true,"events":true,"tour":true,"merch":true,"membership":true,"community":true}}')
ON CONFLICT (key) DO NOTHING;

-- RPC: reserve tickets (with sales override)
CREATE OR REPLACE FUNCTION public.zone_reserve(p_event uuid, p_category uuid, p_qty integer, p_seats jsonb, p_sale_type text, p_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE u uuid := auth.uid(); e public.tour_events; c public.ticket_types; h public.reservation_holds; sched jsonb;
  mode text; tz text; held integer; tier text; lim integer; mins integer; open_at timestamptz; close_at timestamptz; seat text;
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Please sign in to reserve tickets.'; END IF;
  SELECT * INTO e FROM public.tour_events WHERE id = p_event FOR UPDATE;
  IF e.id IS NULL THEN RAISE EXCEPTION 'This event could not be found.'; END IF;
  IF e.status IN ('Cancelled','Unpublished','Draft','To Be Announced','Completed') THEN RAISE EXCEPTION 'Tickets are not available: this event is %.', lower(e.status); END IF;
  SELECT * INTO c FROM public.ticket_types WHERE id = p_category AND event_id = e.id FOR UPDATE;
  IF c.id IS NULL THEN RAISE EXCEPTION 'Please choose a ticket category for this event.'; END IF;
  IF p_qty IS NULL OR p_qty < 1 THEN RAISE EXCEPTION 'Please choose at least one ticket.'; END IF;
  mode := coalesce(e.payload->>'salesControl', 'scheduled');
  tz := split_part(coalesce(e.payload->>'timezone','Asia/Manila'),' ',1);
  IF mode = 'closed' THEN RAISE EXCEPTION 'Ticket sales for this event are closed.'; END IF;
  IF mode = 'paused' THEN RAISE EXCEPTION 'Ticket sales are paused right now. Please check back soon.'; END IF;
  SELECT s INTO sched FROM jsonb_array_elements(coalesce(e.payload->'schedules','[]'::jsonb)) s WHERE s->>'type' = coalesce(p_sale_type,'General Sale') LIMIT 1;
  IF mode = 'scheduled' THEN
    open_at := nullif(e.payload->>'salesOpenAt','')::timestamptz;
    close_at := nullif(e.payload->>'salesCloseAt','')::timestamptz;
    IF open_at IS NOT NULL THEN
      IF now() < open_at THEN RAISE EXCEPTION 'Ticket sales open on %.', to_char(open_at AT TIME ZONE tz, 'Mon DD, YYYY HH12:MI AM'); END IF;
      IF close_at IS NOT NULL AND now() > close_at THEN RAISE EXCEPTION 'Ticket sales have ended.'; END IF;
    ELSIF e.status NOT IN ('General Sale Open','Presale Open') THEN
      IF sched IS NULL OR NOT coalesce((sched->>'active')::boolean,false)
        OR now() < ((sched->>'openDate')||' '||(sched->>'openTime'))::timestamp AT TIME ZONE tz
        OR now() > ((sched->>'closeDate')||' '||(sched->>'closeTime'))::timestamp AT TIME ZONE tz THEN
        RAISE EXCEPTION 'Ticket sales for this event have not opened yet.';
      END IF;
    END IF;
  END IF;
  -- presale restrictions always apply
  IF coalesce(p_sale_type,'General Sale') <> 'General Sale' THEN
    IF sched IS NULL THEN RAISE EXCEPTION 'This presale is not available for this event.'; END IF;
    IF mode <> 'open' AND NOT coalesce((sched->>'active')::boolean,false) THEN RAISE EXCEPTION 'This presale is not active.'; END IF;
    SELECT m.tier INTO tier FROM public.memberships m WHERE m.user_id = u AND (m.expires_at IS NULL OR m.expires_at > now());
    IF jsonb_array_length(coalesce(sched->'eligibleGroups','[]'::jsonb)) > 0 AND NOT (sched->'eligibleGroups' ? coalesce(tier,'None')) THEN
      RAISE EXCEPTION 'This presale is only for verified members of: %.', (SELECT string_agg(x, ', ') FROM jsonb_array_elements_text(sched->'eligibleGroups') x);
    END IF;
    IF coalesce(sched->>'presaleCode','') <> '' AND upper(trim(coalesce(p_code,''))) <> upper(sched->>'presaleCode') THEN
      RAISE EXCEPTION 'The access code is incorrect.';
    END IF;
  END IF;
  lim := least(coalesce((c.payload->>'purchaseLimit')::integer, 10), coalesce((sched->>'purchaseLimit')::integer, 10));
  IF p_qty > lim THEN RAISE EXCEPTION 'You can buy up to % tickets in this category.', lim; END IF;
  -- release this user's previous open holds for this event (prevents duplicates)
  UPDATE public.reservation_holds SET released = true WHERE user_id = u AND event_id = e.id AND consumed_order_id IS NULL AND NOT released;
  SELECT coalesce(sum(quantity),0) INTO held FROM public.reservation_holds WHERE category_id = c.id AND NOT released AND consumed_order_id IS NULL AND expires_at > now();
  IF coalesce(c.available_quantity,0) - held < p_qty THEN
    IF coalesce(c.available_quantity,0) - held <= 0 THEN RAISE EXCEPTION 'This ticket category is sold out.'; END IF;
    RAISE EXCEPTION 'Only % tickets are left in this category.', coalesce(c.available_quantity,0) - held;
  END IF;
  IF p_seats IS NOT NULL AND jsonb_array_length(p_seats) > 0 THEN
    IF jsonb_array_length(p_seats) <> p_qty THEN RAISE EXCEPTION 'Please select exactly % seats.', p_qty; END IF;
    FOR seat IN SELECT jsonb_array_elements_text(p_seats) LOOP
      IF EXISTS (SELECT 1 FROM public.reservation_holds WHERE event_id = e.id AND NOT released AND consumed_order_id IS NULL AND expires_at > now() AND seat_ids ? seat)
        OR EXISTS (SELECT 1 FROM public.ticketing_records WHERE kind='ticket' AND event_id=e.id AND payload->>'seatId'=seat) THEN
        RAISE EXCEPTION 'Seat % was just taken. Please pick another.', seat;
      END IF;
    END LOOP;
  END IF;
  SELECT coalesce((payload->>'reservationMinutes')::integer, 10) INTO mins FROM public.platform_config WHERE key='settings';
  INSERT INTO public.reservation_holds(user_id, event_id, category_id, quantity, seat_ids, sale_type, expires_at)
  VALUES (u, e.id, c.id, p_qty, coalesce(p_seats,'[]'::jsonb), coalesce(p_sale_type,'General Sale'), now() + make_interval(mins => coalesce(mins,10)))
  RETURNING * INTO h;
  RETURN jsonb_build_object('id', h.id, 'expiresAt', h.expires_at);
END $$;

CREATE OR REPLACE FUNCTION public.zone_release_hold(p_hold uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path TO 'public'
AS $$ UPDATE public.reservation_holds SET released = true WHERE id = p_hold AND user_id = auth.uid() AND consumed_order_id IS NULL $$;

CREATE OR REPLACE FUNCTION public.zone_set_sales(p_event uuid, p_mode text, p_open timestamptz, p_close timestamptz)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required.'; END IF;
  IF p_mode NOT IN ('open','paused','closed','scheduled') THEN RAISE EXCEPTION 'Unknown sales mode.'; END IF;
  UPDATE public.tour_events SET
    payload = coalesce(payload,'{}'::jsonb) || jsonb_build_object('salesControl', p_mode, 'salesOpenAt', p_open, 'salesCloseAt', p_close),
    status = CASE p_mode WHEN 'open' THEN 'General Sale Open' WHEN 'paused' THEN 'Sales Paused' WHEN 'closed' THEN 'Sales Closed' ELSE CASE WHEN status IN ('General Sale Open','Sales Paused','Sales Closed') THEN 'Upcoming' ELSE status END END
  WHERE id = p_event;
  INSERT INTO public.activity_logs(user_id, action, detail) VALUES (auth.uid(), 'sales_'||p_mode, jsonb_build_object('event', p_event, 'open', p_open, 'close', p_close));
END $$;

-- RPC: merchandise order
CREATE OR REPLACE FUNCTION public.zone_create_product_order(p_items jsonb, p_shipping jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE u uuid := auth.uid(); it jsonb; p public.products; q integer; ref text; total numeric := 0;
BEGIN
  IF u IS NULL THEN RAISE EXCEPTION 'Please sign in to check out.'; END IF;
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN RAISE EXCEPTION 'Your cart is empty.'; END IF;
  IF coalesce(p_shipping->>'name','') = '' OR coalesce(p_shipping->>'address','') = '' OR coalesce(p_shipping->>'country','') = '' THEN
    RAISE EXCEPTION 'Please complete your shipping details.'; END IF;
  ref := 'ZM-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    q := (it->>'quantity')::integer;
    SELECT * INTO p FROM public.products WHERE id = (it->>'productId')::uuid FOR UPDATE;
    IF p.id IS NULL OR NOT p.published THEN RAISE EXCEPTION 'A product in your cart is no longer available.'; END IF;
    IF q IS NULL OR q < 1 THEN RAISE EXCEPTION 'Invalid quantity for %.', p.name; END IF;
    IF coalesce(p.stock,0) < q THEN RAISE EXCEPTION 'Only % left of %.', coalesce(p.stock,0), p.name; END IF;
    UPDATE public.products SET stock = stock - q WHERE id = p.id;
    INSERT INTO public.product_orders(user_id, product_id, quantity, total_amount, unit_price, variant, shipping, order_ref, status, payment_status)
    VALUES (u, p.id, q, p.price * q, p.price, it->>'variant', p_shipping, ref, 'Awaiting Payment', 'Unpaid');
    total := total + p.price * q;
  END LOOP;
  RETURN jsonb_build_object('orderRef', ref, 'total', total);
END $$;

CREATE OR REPLACE FUNCTION public.zone_cancel_product_order(p_ref text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM public.product_orders WHERE order_ref = p_ref AND (user_id = auth.uid() OR public.is_admin()) AND status IN ('Awaiting Payment','Processing') AND payment_status IN ('Unpaid','Failed','Expired') FOR UPDATE LOOP
    UPDATE public.products SET stock = coalesce(stock,0) + r.quantity WHERE id = r.product_id;
    UPDATE public.product_orders SET status = 'Cancelled', payment_status = 'Cancelled', updated_at = now() WHERE id = r.id;
  END LOOP;
  IF NOT FOUND THEN RAISE EXCEPTION 'This order can no longer be cancelled. Please submit a refund request instead.'; END IF;
END $$;

-- RPC: review membership
CREATE OR REPLACE FUNCTION public.zone_review_membership(p_app uuid, p_approve boolean, p_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE a public.membership_applications; pl public.membership_plans; code text;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required.'; END IF;
  SELECT * INTO a FROM public.membership_applications WHERE id = p_app FOR UPDATE;
  IF a.id IS NULL THEN RAISE EXCEPTION 'Application not found.'; END IF;
  SELECT * INTO pl FROM public.membership_plans WHERE id = a.plan_id;
  IF p_approve THEN
    code := 'ZONE-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
    INSERT INTO public.memberships(user_id, tier, code, expires_at) VALUES (a.user_id, pl.name, code, now() + make_interval(days => pl.duration_days))
    ON CONFLICT (user_id) DO UPDATE SET tier = EXCLUDED.tier, code = EXCLUDED.code, expires_at = EXCLUDED.expires_at;
    UPDATE public.membership_applications SET status = 'Approved', member_code = code, admin_note = p_note WHERE id = a.id;
    INSERT INTO public.notifications(user_id, title, message, category) VALUES (a.user_id, 'Membership approved', 'Your '||pl.name||' membership is active. Member ID: '||code, 'Membership');
  ELSE
    UPDATE public.membership_applications SET status = 'Rejected', admin_note = p_note WHERE id = a.id;
    INSERT INTO public.notifications(user_id, title, message, category) VALUES (a.user_id, 'Membership application update', 'Your '||pl.name||' application was not approved.'||coalesce(' '||p_note,''), 'Membership');
  END IF;
END $$;

GRANT EXECUTE ON FUNCTION public.zone_reserve(uuid,uuid,integer,jsonb,text,text), public.zone_release_hold(uuid), public.zone_set_sales(uuid,text,timestamptz,timestamptz),
  public.zone_create_product_order(jsonb,jsonb), public.zone_cancel_product_order(text), public.zone_review_membership(uuid,boolean,text), public.is_admin() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.zone_reserve(uuid,uuid,integer,jsonb,text,text), public.zone_release_hold(uuid), public.zone_set_sales(uuid,text,timestamptz,timestamptz),
  public.zone_create_product_order(jsonb,jsonb), public.zone_cancel_product_order(text), public.zone_review_membership(uuid,boolean,text) FROM anon;
