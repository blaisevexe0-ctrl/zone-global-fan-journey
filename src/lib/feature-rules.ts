import { z } from 'zod';

export const text = z.string().trim().min(1).max(5000);
export const actionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('post'), content: text, artistId: z.number().int().optional(), image: z.string().url().optional() }),
  z.object({ action: z.literal('comment'), postId: z.string().uuid(), content: text, parentId: z.string().uuid().optional() }),
  z.object({ action: z.literal('like'), postId: z.string().uuid(), liked: z.boolean() }),
  z.object({ action: z.literal('follow'), artistId: z.number().int(), following: z.boolean() }),
  z.object({ action: z.literal('wishlist'), productId: z.string().uuid(), saved: z.boolean() }),
  z.object({ action: z.literal('vote'), pollId: z.string().uuid(), option: z.number().int().min(0).max(9) }),
  z.object({ action: z.literal('letter'), artistId: z.number().int(), subject: text, content: text }),
  z.object({ action: z.literal('read'), id: z.string().uuid().optional() }),
  z.object({ action: z.literal('review'), productId: z.string().uuid(), rating: z.number().int().min(1).max(5), content: text }),
  z.object({ action: z.literal('membership'), planId: z.string().uuid(), name: text, country: text }),
  z.object({ action: z.literal('cancelOrder'), ref: text }),
]);
export type MemberAction = z.infer<typeof actionSchema>;
export function requireAdmin(value: unknown) { if (value !== true) throw new Error('Administrator access required.'); }
export type FeedPost = { id: string; artist_id: number | null; user_id: string | null; content: string | null; image_url: string | null; created_at: string; source_kind: string | null; source_id: string | null; likes: number; comments: number };
export function filterFeed(posts: FeedPost[], tab: string, follows: number[], artist: string, term: string) {
  const filtered = posts.filter(p => (artist === 'all' || String(p.artist_id) === artist) && (p.content ?? '').toLowerCase().includes(term.toLowerCase()) &&
    (tab !== 'Artist Posts' || (p.artist_id !== null && p.source_kind !== null)) &&
    (tab !== 'Fan Discussions' || p.source_kind === null) &&
    (tab !== 'Official Announcements' || p.source_kind !== null));
  return [...filtered].sort((a, b) => tab === 'Trending' ? (b.likes + b.comments) - (a.likes + a.comments) :
    tab === 'For You' ? Number(follows.includes(b.artist_id ?? -1)) - Number(follows.includes(a.artist_id ?? -1)) || b.created_at.localeCompare(a.created_at) : b.created_at.localeCompare(a.created_at));
}
export function countdown(at: string, now: number) { const delta = Math.max(0, new Date(at).getTime() - now); return { days: Math.floor(delta / 86400000), hours: Math.floor(delta / 3600000) % 24, minutes: Math.floor(delta / 60000) % 60, seconds: Math.floor(delta / 1000) % 60, released: delta === 0 }; }
export function activeMembership(m: { expires_at?: string | null } | null, now: number) { return !!m && (!m.expires_at || new Date(m.expires_at).getTime() > now); }
