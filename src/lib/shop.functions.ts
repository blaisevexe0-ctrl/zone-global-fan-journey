import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

function publicShopClient() {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Shop connection settings are unavailable.');
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
    headers.set('apikey', key);
    return fetch(input, { ...init, headers });
  } } });
}

export const getShop = createServerFn({ method: 'GET' }).handler(async () => {
  const { data, error } = await publicShopClient().from('products').select('id,name,description,category,image_url,price,stock,status,variants,gallery,published,currency,created_at').eq('published', true).order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const getProductReviews = createServerFn({ method: 'GET' }).inputValidator(z.object({ id: z.string().uuid() })).handler(async ({ data }) => {
  const { data: reviews, error } = await publicShopClient().from('product_reviews').select('id,rating,content,created_at').eq('product_id', data.id).eq('status', 'Published').order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return reviews ?? [];
});

export const getShopAccount = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [wishlist, orders] = await Promise.all([
    context.supabase.from('product_wishlist').select('product_id').eq('user_id', context.userId),
    context.supabase.from('product_orders').select('*,products(name,image_url,currency)').eq('user_id', context.userId).order('created_at', { ascending: false }),
  ]);
  if (wishlist.error) throw new Error(wishlist.error.message);
  if (orders.error) throw new Error(orders.error.message);
  return { wishlist: (wishlist.data ?? []).map(row => row.product_id), orders: orders.data ?? [] };
});