import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { actionSchema, requireAdmin, type FeedPost } from './feature-rules';
import { allowedFields, resourceFor } from './admin-resources';
import { shopOrderSchema, validateShopItems } from './shop-rules';
/* eslint-disable @typescript-eslint/no-explicit-any */
async function rows(p: PromiseLike<{data:any;error:any}>) { const {data,error}=await p; if(error) throw new Error(error.message); return data??[]; }
function publicClient() {
 const url=process.env['SUPABASE_URL']; const key=process.env['SUPABASE_PUBLISHABLE_KEY'];
 if(!url||!key) throw new Error('Website connection settings are unavailable.');
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{const h=new Headers(init?.headers); if(key.startsWith('sb_') && h.get('Authorization')===`Bearer ${key}`)h.delete('Authorization'); h.set('apikey',key); return fetch(input,{...init,headers:h});}}});
}
export const getCommunity = createServerFn({method:'GET'}).handler(async()=>{
 const db=publicClient();
 const [posts,artists,polls,content,likes,comments]=await Promise.all([
  rows(db.from('posts').select('id,artist_id,user_id,content,image_url,created_at,source_kind,source_id').eq('status','published').order('created_at',{ascending:false}).limit(200)),
  rows(db.from('artists').select('id,name,stage_name,profile_image,birthday,debut_date,gallery').eq('Status','Published').order('sort_order')),
  rows(db.from('community_polls').select('*').eq('status','Published').order('created_at',{ascending:false}).limit(100)),
  rows(db.from('community_content').select('*').eq('status','Published').order('event_at',{ascending:true}).limit(200)),
  rows(db.from('likes').select('post_id').limit(1000)),rows(db.from('comments').select('post_id').limit(1000))]);
 // Counts include only real likes/comments. NPC activity is never queried here.
 const feed:FeedPost[]=posts.map((p:any)=>({...p,likes:likes.filter((l:any)=>l.post_id===p.id).length,comments:comments.filter((c:any)=>c.post_id===p.id).length}));
 const totals=await rows(db.from('poll_totals').select('*'));
 return {posts:feed,artists:artists as any[],polls:polls as any[],content:content as any[],totals:totals as any[]};
});
export const getPost = createServerFn({method:'GET'}).inputValidator(z.object({id:z.string().uuid()})).handler(async({data})=>{
 const db=publicClient();
 const post=await rows(db.from('posts').select('*').eq('id',data.id).eq('status','published').maybeSingle());
 const comments=await rows(db.from('comments').select('id,user_id,content,parent_id,created_at').eq('post_id',data.id).order('created_at').limit(500));
 return {post: Array.isArray(post)?null:post,comments:comments as any[]};
});
export const getMember = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const db=context.supabase as any; const u=context.userId;
 const [follows,likes,wishlist,votes,letters,notifications,membership,applications,orders,tickets,support]=await Promise.all([
 rows(db.from('artist_follows').select('artist_id').eq('user_id',u)),rows(db.from('likes').select('post_id').eq('user_id',u)),rows(db.from('product_wishlist').select('product_id').eq('user_id',u)),rows(db.from('poll_votes').select('poll_id,option_index').eq('user_id',u)),rows(db.from('fan_letters').select('*').eq('user_id',u).order('created_at',{ascending:false})),rows(db.from('notifications').select('*').eq('user_id',u).order('created_at',{ascending:false}).limit(200)),rows(db.from('memberships').select('*').eq('user_id',u).maybeSingle()),rows(db.from('membership_applications').select('*').eq('user_id',u)),rows(db.from('product_orders').select('*,products(name,image_url)').eq('user_id',u).order('created_at',{ascending:false}).limit(300)),rows(db.from('ticket_orders').select('*').eq('user_id',u).order('created_at',{ascending:false})),rows(db.from('contact_messages').select('*').eq('user_id',u).order('created_at',{ascending:false}))]);
 return {follows:follows.map((r:any)=>r.artist_id) as number[],likes:likes.map((r:any)=>r.post_id) as string[],wishlist:wishlist.map((r:any)=>r.product_id) as string[],votes:votes as any[],letters:letters as any[],notifications:notifications as any[],membership:Array.isArray(membership)?null:membership,applications:applications as any[],orders:orders as any[],tickets:tickets as any[],support:support as any[]};
});
export const memberAction = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(actionSchema).handler(async({data,context})=>{
 const db=context.supabase as any; const user_id=context.userId;
 switch(data.action){
 case 'post': { if(data.artistId!==undefined){requireAdmin(await rows(db.rpc('is_admin')));} return rows(db.from('posts').insert({user_id,content:data.content,...(data.image?{image_url:data.image}:{}),...(data.artistId!==undefined?{artist_id:data.artistId}:{}),status:'published'}).select('id').single()); }
 case 'comment': return rows(db.from('comments').insert({user_id,post_id:data.postId,content:data.content,...(data.parentId?{parent_id:data.parentId}:{})}));
 case 'like': return data.liked ? rows(db.from('likes').delete().eq('user_id',user_id).eq('post_id',data.postId)) : rows(db.from('likes').insert({user_id,post_id:data.postId}));
 case 'follow': return data.following ? rows(db.from('artist_follows').delete().eq('user_id',user_id).eq('artist_id',data.artistId)) : rows(db.from('artist_follows').insert({user_id,artist_id:data.artistId}));
 case 'wishlist': return data.saved ? rows(db.from('product_wishlist').delete().eq('user_id',user_id).eq('product_id',data.productId)) : rows(db.from('product_wishlist').insert({user_id,product_id:data.productId}));
 case 'vote': return rows(db.from('poll_votes').insert({user_id,poll_id:data.pollId,option_index:data.option}));
 case 'letter': return rows(db.from('fan_letters').insert({user_id,artist_id:data.artistId,subject:data.subject,content:data.content}));
 case 'read': { let q=db.from('notifications').update({is_read:true}).eq('user_id',user_id); if(data.id)q=q.eq('id',data.id); return rows(q); }
 case 'review': return rows(db.from('product_reviews').insert({user_id,product_id:data.productId,rating:data.rating,content:data.content}));
 case 'membership': return rows(db.from('membership_applications').insert({user_id,plan_id:data.planId,full_name:data.name,country:data.country,status:'Pending'}));
 case 'cancelOrder': return rows(db.rpc('zone_cancel_product_order',{p_ref:data.ref}));
 }
});
export const getAdmin = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({table:z.string(),page:z.number().int().min(0).default(0)})).handler(async({data,context})=>{
 const db=context.supabase as any; requireAdmin(await rows(db.rpc('is_admin'))); resourceFor(data.table);
 const result=await db.from(data.table).select('*',{count:'exact'}).order('created_at',{ascending:false}).range(data.page*50,data.page*50+49);
 if(result.error)throw new Error(result.error.message);
 const artists=await rows(db.from('artists').select('id,name,stage_name'));
 return {rows:result.data as any[],count:result.count??0,artists:artists as any[]};
});
export const saveAdmin = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({table:z.string(),id:z.union([z.string(),z.number()]).optional(),row:z.record(z.string(),z.unknown())})).handler(async({data,context})=>{
 const db=context.supabase as any; requireAdmin(await rows(db.rpc('is_admin'))); const r=resourceFor(data.table); const row=allowedFields(data.table,data.row);
 if(!data.id && !r.create)throw new Error('This resource cannot be created here.');
 for(const f of r.fields){ if(f.required && (row[f.key]===null || row[f.key]==='' || row[f.key]===undefined))throw new Error(`${f.label} is required.`); if(f.options && row[f.key]!=null && !f.options.includes(String(row[f.key])))throw new Error(`Invalid ${f.label}.`); if(f.type==='number'&&row[f.key]!=null&&(!Number.isFinite(row[f.key])||Number(row[f.key])<0))throw new Error(`${f.label} must be a nonnegative number.`); }
 if(data.table==='posts'&&!data.id){row['user_id']=context.userId;row['source_kind']='official_post';row['source_id']=crypto.randomUUID();}
 if(data.table==='product_orders' && ['Shipped','Delivered'].includes(String(row['status']))){const order=await rows(db.from('product_orders').select('payment_status').eq('id',data.id).single()); if(order.payment_status!=='Paid')throw new Error('Only confirmed paid orders can be shipped.');}
 if(data.table==='community_polls' && data.id){const voted=await rows(db.from('poll_votes').select('poll_id').eq('poll_id',data.id).limit(1)); if(voted.length){const old=await rows(db.from('community_polls').select('options').eq('id',data.id).single()); if(JSON.stringify(old.options)!==JSON.stringify(row['options']))throw new Error('Voting choices cannot change after a vote.');}}
 return rows(data.id ? db.from(data.table).update(row).eq(data.table==='memberships'?'user_id':'id',data.id).select().single() : db.from(data.table).insert(row).select().single());
});
export const reviewMembership = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({id:z.string().uuid(),approve:z.boolean(),note:z.string().max(5000)})).handler(async({data,context})=>{
 requireAdmin(await rows(context.supabase.rpc('is_admin'))); return rows(context.supabase.rpc('zone_review_membership',{p_app:data.id,p_approve:data.approve,p_note:data.note}));
});
export const simulateFan = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({npcId:z.string().uuid(),postId:z.string().uuid(),reaction:z.enum(['comment','like','reaction']),content:z.string().trim().max(5000)})).handler(async({data,context})=>{
 const db=context.supabase as any;requireAdmin(await rows(db.rpc('is_admin')));
 const npc=await rows(db.from('npc_accounts').select('active').eq('id',data.npcId).single()); const post=await rows(db.from('posts').select('source_kind').eq('id',data.postId).single());
 if(!npc.active||!post.source_kind)throw new Error('Choose an active simulated fan and official content.');
 return rows(db.from('npc_activity').insert({npc_id:data.npcId,post_id:data.postId,reaction:data.reaction,content:data.content}));
});
export const createShopOrder = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(shopOrderSchema).handler(async({data,context})=>{
 const {data:products,error}=await context.supabase.from('products').select('id,name,stock,published,currency,variants').in('id',data.items.map(i=>i.productId));
 if(error)throw new Error(error.message);
 validateShopItems(data.items,products??[]);
 return rows(context.supabase.rpc('zone_create_product_order',{p_items:data.items,p_shipping:data.shipping}));
});
