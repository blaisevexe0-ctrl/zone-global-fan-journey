ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS source_kind text, ADD COLUMN IF NOT EXISTS source_id text;
CREATE UNIQUE INDEX IF NOT EXISTS zone_post_source ON public.posts(source_kind,source_id) WHERE source_kind IS NOT NULL;
CREATE INDEX IF NOT EXISTS zone_posts_feed ON public.posts(status,created_at DESC);
CREATE INDEX IF NOT EXISTS zone_comments_post ON public.comments(post_id,created_at);
CREATE INDEX IF NOT EXISTS zone_likes_post ON public.likes(post_id);
CREATE POLICY zone_posts_admin_insert ON public.posts FOR INSERT TO authenticated WITH CHECK(public.is_admin());
CREATE POLICY zone_posts_owner_read ON public.posts FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE TABLE public.artist_follows(user_id uuid NOT NULL,artist_id bigint NOT NULL REFERENCES public.artists(id),created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(user_id,artist_id));
GRANT SELECT,INSERT,DELETE ON public.artist_follows TO authenticated; GRANT ALL ON public.artist_follows TO service_role;
ALTER TABLE public.artist_follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY follows_own ON public.artist_follows FOR ALL TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
CREATE TABLE public.product_wishlist(user_id uuid NOT NULL,product_id uuid NOT NULL REFERENCES public.products(id),created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(user_id,product_id));
GRANT SELECT,INSERT,DELETE ON public.product_wishlist TO authenticated; GRANT ALL ON public.product_wishlist TO service_role;
ALTER TABLE public.product_wishlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY wishlist_own ON public.product_wishlist FOR ALL TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
CREATE TABLE public.product_reviews(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,product_id uuid NOT NULL REFERENCES public.products(id),rating integer NOT NULL,content text NOT NULL,status text NOT NULL DEFAULT 'Published',created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),UNIQUE(user_id,product_id));
GRANT SELECT ON public.product_reviews TO anon; GRANT SELECT,INSERT,UPDATE ON public.product_reviews TO authenticated; GRANT ALL ON public.product_reviews TO service_role;
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY reviews_read ON public.product_reviews FOR SELECT TO anon,authenticated USING(status='Published' OR user_id=auth.uid() OR public.is_admin());
CREATE POLICY reviews_insert ON public.product_reviews FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND status='Published' AND EXISTS(SELECT 1 FROM public.product_orders o WHERE o.user_id=auth.uid() AND o.product_id=product_reviews.product_id AND o.payment_status='Paid'));
CREATE POLICY reviews_admin ON public.product_reviews FOR UPDATE TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE TABLE public.fan_letters(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,artist_id bigint NOT NULL REFERENCES public.artists(id),subject text NOT NULL,content text NOT NULL,response text,status text NOT NULL DEFAULT 'Sent',created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE ON public.fan_letters TO authenticated; GRANT ALL ON public.fan_letters TO service_role;
ALTER TABLE public.fan_letters ENABLE ROW LEVEL SECURITY;
CREATE POLICY letters_read ON public.fan_letters FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.is_admin());
CREATE POLICY letters_send ON public.fan_letters FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND response IS NULL AND status='Sent');
CREATE POLICY letters_admin ON public.fan_letters FOR UPDATE TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE TABLE public.community_content(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),kind text NOT NULL DEFAULT 'Schedule',artist_id bigint REFERENCES public.artists(id),title text NOT NULL,description text,event_at timestamptz,media_url text,media_type text NOT NULL DEFAULT 'photo',tracklist jsonb NOT NULL DEFAULT '[]',status text NOT NULL DEFAULT 'Draft',created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.community_content TO anon; GRANT SELECT,INSERT,UPDATE ON public.community_content TO authenticated; GRANT ALL ON public.community_content TO service_role;
ALTER TABLE public.community_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY content_public ON public.community_content FOR SELECT TO anon,authenticated USING(status='Published' OR public.is_admin());
CREATE POLICY content_admin ON public.community_content FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE INDEX zone_content_schedule ON public.community_content(kind,event_at);
CREATE TABLE public.community_polls(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),artist_id bigint REFERENCES public.artists(id),title text NOT NULL,options jsonb NOT NULL DEFAULT '[]',closes_at timestamptz,status text NOT NULL DEFAULT 'Draft',created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.community_polls TO anon; GRANT SELECT,INSERT,UPDATE ON public.community_polls TO authenticated; GRANT ALL ON public.community_polls TO service_role;
ALTER TABLE public.community_polls ENABLE ROW LEVEL SECURITY;
CREATE POLICY polls_public ON public.community_polls FOR SELECT TO anon,authenticated USING(status='Published' OR public.is_admin());
CREATE POLICY polls_admin ON public.community_polls FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE TABLE public.poll_votes(user_id uuid NOT NULL,poll_id uuid NOT NULL REFERENCES public.community_polls(id),option_index integer NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(user_id,poll_id));
GRANT SELECT,INSERT ON public.poll_votes TO authenticated; GRANT ALL ON public.poll_votes TO service_role;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY votes_own ON public.poll_votes FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE POLICY votes_insert ON public.poll_votes FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid());
CREATE TABLE public.npc_accounts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL,active boolean NOT NULL DEFAULT true,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE ON public.npc_accounts TO authenticated; GRANT ALL ON public.npc_accounts TO service_role;
ALTER TABLE public.npc_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY npc_admin ON public.npc_accounts FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE TABLE public.npc_activity(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),npc_id uuid NOT NULL REFERENCES public.npc_accounts(id),post_id uuid NOT NULL REFERENCES public.posts(id),reaction text NOT NULL DEFAULT 'comment',content text,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT ON public.npc_activity TO authenticated; GRANT ALL ON public.npc_activity TO service_role;
ALTER TABLE public.npc_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY npc_activity_admin ON public.npc_activity FOR ALL TO authenticated USING(public.is_admin()) WITH CHECK(public.is_admin());
CREATE OR REPLACE FUNCTION public.zone_validate_community() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
DECLARE p public.community_polls;
BEGIN
 IF TG_TABLE_NAME='poll_votes' THEN
  SELECT * INTO p FROM public.community_polls WHERE id=NEW.poll_id FOR SHARE;
  IF p.id IS NULL OR p.status<>'Published' OR (p.closes_at IS NOT NULL AND p.closes_at<=now()) OR NEW.option_index<0 OR NEW.option_index>=jsonb_array_length(p.options) THEN RAISE EXCEPTION 'This poll is closed or the option is invalid.'; END IF;
 ELSIF TG_TABLE_NAME='product_reviews' THEN
  IF NEW.rating<1 OR NEW.rating>5 OR length(trim(NEW.content))<1 OR length(NEW.content)>5000 THEN RAISE EXCEPTION 'Enter a rating from 1 to 5 and a review.'; END IF;
 ELSIF TG_TABLE_NAME='community_polls' THEN
  IF jsonb_typeof(NEW.options)<>'array' OR jsonb_array_length(NEW.options)<2 OR jsonb_array_length(NEW.options)>10 THEN RAISE EXCEPTION 'A poll needs 2 to 10 choices.'; END IF;
 ELSIF TG_TABLE_NAME='comments' THEN
  IF length(trim(NEW.content))<1 OR length(NEW.content)>5000 THEN RAISE EXCEPTION 'Enter a comment of up to 5000 characters.'; END IF;
  IF NEW.parent_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.comments WHERE id=NEW.parent_id AND post_id=NEW.post_id) THEN RAISE EXCEPTION 'Reply must belong to this post.'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.posts WHERE id=NEW.post_id AND status='published') THEN RAISE EXCEPTION 'Post unavailable.'; END IF;
 ELSIF TG_TABLE_NAME='likes' THEN
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text||NEW.post_id::text,0));
  IF EXISTS(SELECT 1 FROM public.likes WHERE user_id=NEW.user_id AND post_id=NEW.post_id) THEN RETURN NULL; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.posts WHERE id=NEW.post_id AND status='published') THEN RAISE EXCEPTION 'Post unavailable.'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER zone_vote_validate BEFORE INSERT ON public.poll_votes FOR EACH ROW EXECUTE FUNCTION public.zone_validate_community();
CREATE TRIGGER zone_review_validate BEFORE INSERT OR UPDATE ON public.product_reviews FOR EACH ROW EXECUTE FUNCTION public.zone_validate_community();
CREATE TRIGGER zone_poll_validate BEFORE INSERT OR UPDATE ON public.community_polls FOR EACH ROW EXECUTE FUNCTION public.zone_validate_community();
CREATE TRIGGER zone_comment_validate BEFORE INSERT ON public.comments FOR EACH ROW EXECUTE FUNCTION public.zone_validate_community();
CREATE TRIGGER zone_like_validate BEFORE INSERT ON public.likes FOR EACH ROW EXECUTE FUNCTION public.zone_validate_community();
CREATE OR REPLACE FUNCTION public.zone_poll_results(p_poll uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT coalesce(jsonb_object_agg(option_index,n),'{}') FROM (SELECT option_index,count(*) n FROM public.poll_votes WHERE poll_id=p_poll AND EXISTS(SELECT 1 FROM public.community_polls WHERE id=p_poll AND status='Published') GROUP BY option_index) v $$;
REVOKE ALL ON FUNCTION public.zone_poll_results(uuid) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.zone_poll_results(uuid) TO anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.zone_auto_feed() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r jsonb:=to_jsonb(NEW); visible boolean; txt text; img text; a bigint;
BEGIN
 visible:=CASE TG_TABLE_NAME WHEN 'artists' THEN r->>'Status'='Published' WHEN 'Announcement' THEN r->>'Status'='Published' WHEN 'products' THEN (r->>'published')::boolean WHEN 'tour_events' THEN coalesce(r->>'status','') NOT IN ('Draft','Unpublished','Cancelled') ELSE r->>'status'='Published' END;
 IF TG_TABLE_NAME IN ('releases','community_content','community_polls') THEN a:=nullif(r->>'artist_id','')::bigint; ELSIF TG_TABLE_NAME='artists' THEN a:=(r->>'id')::bigint; END IF;
 txt:=coalesce(r->>'title',r->>'event_name',r->>'stage_name',r->>'name','Official update')||CASE WHEN coalesce(r->>'description',r->>'content','')<>'' THEN E'\n\n'||coalesce(r->>'description',r->>'content') ELSE '' END;
 img:=coalesce(r->>'image_url',r->>'cover_url',r->>'profile_image',r->>'media_url',r->'payload'->>'posterUrl');
 IF visible THEN
  INSERT INTO public.posts(content,image_url,artist_id,user_id,status,source_kind,source_id) VALUES(txt,img,a,auth.uid(),'published',TG_TABLE_NAME,r->>'id') ON CONFLICT(source_kind,source_id) WHERE source_kind IS NOT NULL DO UPDATE SET content=EXCLUDED.content,image_url=EXCLUDED.image_url,artist_id=EXCLUDED.artist_id,status='published';
 ELSE UPDATE public.posts SET status='archived' WHERE source_kind=TG_TABLE_NAME AND source_id=r->>'id'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER zone_feed_release AFTER INSERT OR UPDATE ON public.releases FOR EACH ROW EXECUTE FUNCTION public.zone_auto_feed();
CREATE TRIGGER zone_feed_artist AFTER INSERT OR UPDATE ON public.artists FOR EACH ROW EXECUTE FUNCTION public.zone_auto_feed();
CREATE TRIGGER zone_feed_announcement AFTER INSERT OR UPDATE ON public."Announcement" FOR EACH ROW EXECUTE FUNCTION public.zone_auto_feed();
CREATE TRIGGER zone_feed_product AFTER INSERT OR UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.zone_auto_feed();
CREATE TRIGGER zone_feed_event AFTER INSERT OR UPDATE ON public.tour_events FOR EACH ROW EXECUTE FUNCTION public.zone_auto_feed();
CREATE TRIGGER zone_feed_content AFTER INSERT OR UPDATE ON public.community_content FOR EACH ROW EXECUTE FUNCTION public.zone_auto_feed();
CREATE TRIGGER zone_feed_poll AFTER INSERT OR UPDATE ON public.community_polls FOR EACH ROW EXECUTE FUNCTION public.zone_auto_feed();
CREATE OR REPLACE FUNCTION public.zone_community_notify() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid;
BEGIN
 IF TG_TABLE_NAME='comments' THEN
  SELECT user_id INTO u FROM public.posts WHERE id=NEW.post_id;
  IF u IS NOT NULL AND u<>NEW.user_id THEN INSERT INTO public.notifications(user_id,title,message,category) VALUES(u,'New comment',left(NEW.content,180),'Community'); END IF;
  IF NEW.parent_id IS NOT NULL THEN SELECT user_id INTO u FROM public.comments WHERE id=NEW.parent_id; IF u IS NOT NULL AND u<>NEW.user_id THEN INSERT INTO public.notifications(user_id,title,message,category) VALUES(u,'New reply',left(NEW.content,180),'Community'); END IF; END IF;
 ELSIF TG_TABLE_NAME='fan_letters' THEN
  IF NEW.response IS DISTINCT FROM OLD.response AND NEW.response IS NOT NULL THEN INSERT INTO public.notifications(user_id,title,message,category) VALUES(NEW.user_id,'Your fan letter has a reply',left(NEW.response,180),'Fan letters'); END IF;
 ELSIF TG_TABLE_NAME='product_orders' THEN
  IF TG_OP='INSERT' THEN INSERT INTO public.notifications(user_id,title,message,category) VALUES(NEW.user_id,'Order received',NEW.order_ref||' · '||NEW.status,'Orders');
  ELSIF NEW.status IS DISTINCT FROM OLD.status OR NEW.tracking_number IS DISTINCT FROM OLD.tracking_number THEN INSERT INTO public.notifications(user_id,title,message,category) VALUES(NEW.user_id,'Order update',NEW.order_ref||' · '||NEW.status||coalesce(' · '||NEW.tracking_number,''),'Orders'); END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER zone_comment_notify AFTER INSERT ON public.comments FOR EACH ROW EXECUTE FUNCTION public.zone_community_notify();
CREATE TRIGGER zone_letter_notify AFTER UPDATE ON public.fan_letters FOR EACH ROW EXECUTE FUNCTION public.zone_community_notify();
CREATE TRIGGER zone_order_notify AFTER INSERT OR UPDATE ON public.product_orders FOR EACH ROW EXECUTE FUNCTION public.zone_community_notify();
CREATE TRIGGER zone_content_touch BEFORE UPDATE ON public.community_content FOR EACH ROW EXECUTE FUNCTION public.zone_touch();
CREATE TRIGGER zone_polls_touch BEFORE UPDATE ON public.community_polls FOR EACH ROW EXECUTE FUNCTION public.zone_touch();
CREATE TRIGGER zone_letters_touch BEFORE UPDATE ON public.fan_letters FOR EACH ROW EXECUTE FUNCTION public.zone_touch();
CREATE TRIGGER zone_reviews_touch BEFORE UPDATE ON public.product_reviews FOR EACH ROW EXECUTE FUNCTION public.zone_touch();
CREATE TRIGGER zone_npc_touch BEFORE UPDATE ON public.npc_accounts FOR EACH ROW EXECUTE FUNCTION public.zone_touch();
CREATE INDEX zone_notifications_user ON public.notifications(user_id,is_read,created_at DESC);
CREATE INDEX zone_letters_user ON public.fan_letters(user_id,created_at DESC);
CREATE INDEX zone_npc_post ON public.npc_activity(post_id,created_at DESC);