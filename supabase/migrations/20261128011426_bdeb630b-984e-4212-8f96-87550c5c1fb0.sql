ALTER TABLE public.products ADD COLUMN IF NOT EXISTS artist_id bigint REFERENCES public.artists(id), ADD COLUMN IF NOT EXISTS release_date date, ADD COLUMN IF NOT EXISTS preorder_start timestamptz, ADD COLUMN IF NOT EXISTS preorder_end timestamptz, ADD COLUMN IF NOT EXISTS availability text NOT NULL DEFAULT 'Available' CHECK (availability IN ('Coming Soon','Pre-order','Available','Sold Out','Unpublished'));
CREATE INDEX IF NOT EXISTS products_artist_idx ON public.products(artist_id);
CREATE OR REPLACE FUNCTION public.zone_create_product_order(p_items jsonb, p_shipping jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE u uuid := auth.uid(); it jsonb; p public.products; q integer; ref text; total numeric := 0; currency_text text; variant_text text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Please sign in to check out.'; END IF;
 IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 100 THEN RAISE EXCEPTION 'Choose between 1 and 100 cart items.'; END IF;
 IF coalesce(trim(p_shipping->>'name'),'') = '' OR coalesce(trim(p_shipping->>'address'),'') = '' OR coalesce(trim(p_shipping->>'country'),'') = '' OR coalesce(trim(p_shipping->>'phone'),'') = '' THEN RAISE EXCEPTION 'Please complete your shipping details.'; END IF;
 -- Lock products in a stable order; all validation and writes remain in one transaction.
 PERFORM id FROM public.products WHERE id IN (SELECT (v->>'productId')::uuid FROM jsonb_array_elements(p_items) v) ORDER BY id FOR UPDATE;
 ref := 'ZM-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
 FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
  q := (it->>'quantity')::integer;
  SELECT * INTO p FROM public.products WHERE id = (it->>'productId')::uuid;
  IF p.id IS NULL OR NOT p.published OR p.availability = 'Unpublished' THEN RAISE EXCEPTION 'A product in your cart is no longer available.'; END IF;
  IF p.availability IN ('Coming Soon','Sold Out') THEN RAISE EXCEPTION '% is %.', p.name,p.availability; END IF;
  IF p.availability = 'Pre-order' AND ((p.preorder_start IS NOT NULL AND now() < p.preorder_start) OR (p.preorder_end IS NOT NULL AND now() > p.preorder_end)) THEN RAISE EXCEPTION 'Preorders are not open for %.', p.name; END IF;
  IF q IS NULL OR q < 1 OR q > 100 THEN RAISE EXCEPTION 'Invalid quantity for %.',p.name; END IF;
  IF coalesce(p.stock,0) < q THEN RAISE EXCEPTION 'Only % left of %.',coalesce(p.stock,0),p.name; END IF;
  IF currency_text IS NOT NULL AND currency_text <> p.currency THEN RAISE EXCEPTION 'Please check out products in the same currency together.'; END IF;
  currency_text := p.currency;
  variant_text := coalesce(it->>'variant','');
  IF jsonb_typeof(p.variants) = 'array' AND jsonb_array_length(p.variants) > 0 THEN
   IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(p.variants) v WHERE (jsonb_typeof(v) = 'string' AND v #>> '{}' = variant_text) OR (jsonb_typeof(v) = 'object' AND v->>'name' = variant_text)) THEN RAISE EXCEPTION 'Choose an available variant for %.',p.name; END IF;
  ELSIF variant_text <> '' THEN RAISE EXCEPTION 'Invalid variant for %.',p.name;
  END IF;
  UPDATE public.products SET stock = stock - q WHERE id = p.id;
  INSERT INTO public.product_orders(user_id,product_id,quantity,total_amount,unit_price,variant,shipping,order_ref,status,payment_status) VALUES(u,p.id,q,p.price*q,p.price,nullif(variant_text,''),p_shipping,ref,'Awaiting Payment','Unpaid');
  total := total + p.price*q;
 END LOOP;
 RETURN jsonb_build_object('orderRef',ref,'total',total);
END $$;
REVOKE ALL ON FUNCTION public.zone_create_product_order(jsonb,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.zone_create_product_order(jsonb,jsonb) TO authenticated,service_role;