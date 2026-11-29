import { sb } from "./db";
import { q, type Row } from "./queries";

/**
 * Real database access for the four official ZONÉ BOY artist accounts.
 *
 * Official membership is decided from the `artists` table (name / stage_name / slug),
 * never from a hardcoded list of post ids, so the feed always reflects the database.
 */
export const OFFICIAL_MEMBERS = ["SEOHA", "JUN", "RYU", "RAON"] as const;
export type OfficialMember = (typeof OFFICIAL_MEMBERS)[number];
export type ArtistFilter = "ALL" | OfficialMember;

const normalize = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();

const tokens = (value: unknown) =>
  normalize(value)
    .split(/[^A-Z]+/)
    .filter(Boolean);

/** Which official member an `artists` row represents, or null for anyone else. */
export function officialMemberOf(artist: Row | null | undefined): OfficialMember | null {
  if (!artist) return null;
  const all = [
    ...tokens(artist["stage_name"]),
    ...tokens(artist["name"]),
    ...tokens(artist["slug"]),
  ];
  return OFFICIAL_MEMBERS.find((member) => all.includes(member)) ?? null;
}

export type OfficialArtist = {
  id: number;
  member: OfficialMember;
  name: string;
  stageName: string | null;
  image: string | null;
};

/** Maps raw `artists` rows to the official members, in SEOHA/JUN/RYU/RAON order. */
export function officialArtistsFrom(rows: Row[] | null | undefined): OfficialArtist[] {
  const found = new Map<OfficialMember, OfficialArtist>();
  for (const row of rows ?? []) {
    const status = String(row["Status"] ?? row["status"] ?? "published").toLowerCase();
    if (status && status !== "published") continue;
    const member = officialMemberOf(row);
    if (!member || found.has(member)) continue;
    found.set(member, {
      id: Number(row["id"]),
      member,
      name: String(row["name"] ?? member),
      stageName: (row["stage_name"] as string | null) ?? null,
      image: (row["profile_image"] as string | null) ?? null,
    });
  }
  return OFFICIAL_MEMBERS.map((member) => found.get(member)).filter(Boolean) as OfficialArtist[];
}

export type ArtistMedia = { url: string; type: "image" | "video" };

export type ArtistUpdate = {
  id: string;
  artistId: number;
  member: OfficialMember;
  artistName: string;
  avatar: string | null;
  caption: string;
  media: ArtistMedia[];
  createdAt: string;
  likes: number;
  comments: number;
  authorId: string | null;
};

const DRAFT_STATUSES = ["draft", "hidden", "archived", "pending", "rejected", "unpublished"];

/** Drafts and unpublished rows must never reach a public feed. */
export function isPublicPost(post: Row): boolean {
  const status = String(post["status"] ?? "").toLowerCase();
  return !DRAFT_STATUSES.includes(status);
}

function mediaOf(post: Row): ArtistMedia[] {
  const media: ArtistMedia[] = [];
  const raw = post["media_urls"];
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      const item = entry as { url?: unknown; type?: unknown };
      if (typeof item?.url === "string" && item.url) {
        media.push({ url: item.url, type: item.type === "video" ? "video" : "image" });
      }
    }
  }
  const primary = post["image_url"];
  if (typeof primary === "string" && primary && !media.some((m) => m.url === primary)) {
    const kind = String(post["media_type"] ?? "").toLowerCase();
    media.unshift({ url: primary, type: kind === "video" ? "video" : "image" });
  }
  return media;
}

export function toArtistUpdate(post: Row, artist: OfficialArtist, likes = 0, comments = 0): ArtistUpdate {
  return {
    id: String(post["id"]),
    artistId: artist.id,
    member: artist.member,
    artistName: artist.stageName || artist.name || artist.member,
    avatar: artist.image,
    caption: String(post["content"] ?? ""),
    media: mediaOf(post),
    createdAt: String(post["created_at"] ?? new Date().toISOString()),
    likes,
    comments,
    authorId: (post["author_id"] as string | null) ?? (post["user_id"] as string | null) ?? null,
  };
}

const countBy = (rows: Row[] | null | undefined) => {
  const map = new Map<string, number>();
  for (const row of rows ?? []) {
    const key = String(row["post_id"] ?? "");
    if (!key) continue;
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return map;
};

async function loadOfficialArtists(): Promise<OfficialArtist[]> {
  const rows = await q<Row[]>(sb.from("artists").select("*"));
  return officialArtistsFrom(rows);
}

export const officialArtistsQuery = {
  queryKey: ["official-artists"],
  queryFn: loadOfficialArtists,
  staleTime: 60_000,
};

export const artistUpdatesQuery = {
  queryKey: ["artist-updates"],
  queryFn: async (): Promise<ArtistUpdate[]> => {
    const official = await loadOfficialArtists();
    if (!official.length) return [];
    const byId = new Map(official.map((artist) => [artist.id, artist]));
    const posts = await q<Row[]>(
      sb
        .from("posts")
        .select("*")
        .in("artist_id", official.map((artist) => artist.id))
        .order("created_at", { ascending: false })
        .limit(60),
    );
    const visible = (posts ?? []).filter((post) => post["artist_id"] != null && isPublicPost(post));
    if (!visible.length) return [];
    const ids = visible.map((post) => String(post["id"]));
    const [likes, comments] = await Promise.all([
      q<Row[]>(sb.from("likes").select("post_id").in("post_id", ids)).catch(() => []),
      q<Row[]>(sb.from("comments").select("post_id").in("post_id", ids)).catch(() => []),
    ]);
    const likeCounts = countBy(likes);
    const commentCounts = countBy(comments);
    return visible
      .map((post) => {
        const artist = byId.get(Number(post["artist_id"]));
        if (!artist) return null;
        return toArtistUpdate(post, artist, likeCounts.get(String(post["id"])) ?? 0, commentCounts.get(String(post["id"])) ?? 0);
      })
      .filter(Boolean) as ArtistUpdate[];
  },
  staleTime: 15_000,
};

/** Published updates for a single artist, used by the artist profile page. */
export const artistUpdatesForQuery = (artistId: number) => ({
  queryKey: ["artist-updates", "artist", artistId],
  enabled: Number.isFinite(artistId) && artistId > 0,
  queryFn: async (): Promise<ArtistUpdate[]> => {
    const all = await artistUpdatesQuery.queryFn();
    return all.filter((update) => update.artistId === artistId);
  },
  staleTime: 15_000,
});

/** Filters the feed for the ALL / SEOHA / JUN / RYU / RAON tabs. */
export function filterArtistUpdates(updates: ArtistUpdate[], filter: ArtistFilter): ArtistUpdate[] {
  if (filter === "ALL") return updates;
  return updates.filter((update) => update.member === filter);
}

export async function toggleLike(postId: string, userId: string): Promise<boolean> {
  const existing = await sb.from("likes").select("id").eq("post_id", postId).eq("user_id", userId).maybeSingle();
  if (existing.error) throw new Error(existing.error.message);
  if (existing.data) {
    const { error } = await sb.from("likes").delete().eq("id", (existing.data as Row)["id"] as string);
    if (error) throw new Error(error.message);
    return false;
  }
  const { error } = await sb.from("likes").insert({ post_id: postId, user_id: userId });
  if (error) throw new Error(error.message);
  return true;
}

export async function loadComments(postId: string) {
  return q<Row[]>(
    sb.from("comments").select("id,content,created_at,user_id").eq("post_id", postId).order("created_at", { ascending: true }),
  );
}

export async function addComment(postId: string, userId: string, content: string) {
  const body = content.trim();
  if (!body) throw new Error("Write a comment first.");
  const { error } = await sb.from("comments").insert({ post_id: postId, user_id: userId, content: body });
  if (error) throw new Error(error.message);
}

/* ------------------------------------------------------------------ *
 * Artist studio (drafts, publishing, media, profile)
 * ------------------------------------------------------------------ */

export type ArtistPostInput = {
  artistId: number;
  authorId: string;
  authorName: string;
  authorAvatar?: string | null;
  caption: string;
  media: ArtistMedia[];
  status: "draft" | "published";
};

const AUTHOR_COLUMNS = ["author_id", "author_kind", "author_name", "author_avatar_url", "media_urls", "media_type"];

function fullPayload(input: ArtistPostInput) {
  const first = input.media[0];
  return {
    user_id: input.authorId,
    artist_id: input.artistId,
    content: input.caption,
    image_url: first?.url ?? null,
    media_type: first?.type ?? "image",
    media_urls: input.media,
    status: input.status,
    source_kind: "artist",
    author_id: input.authorId,
    author_kind: "artist",
    author_name: input.authorName,
    author_avatar_url: input.authorAvatar ?? null,
  };
}

function minimalPayload(input: ArtistPostInput) {
  const first = input.media[0];
  return {
    user_id: input.authorId,
    artist_id: input.artistId,
    content: input.caption,
    image_url: first?.url ?? null,
    status: input.status,
    source_kind: "artist",
  };
}

const mentionsMissingColumn = (message: string | undefined) =>
  !!message && (message.includes("schema cache") || message.includes("does not exist") || message.includes("column"));

/** Publishes or drafts an artist post; keeps the authenticated publisher id in the row. */
export async function saveArtistPost(input: ArtistPostInput, existingId?: string) {
  const attempt = async (payload: Record<string, unknown>) =>
    existingId
      ? sb.from("posts").update(payload).eq("id", existingId).select("id").maybeSingle()
      : sb.from("posts").insert(payload).select("id").maybeSingle();

  let { data, error } = await attempt(fullPayload(input));
  // The author/media columns ship with the migration; fall back so posting keeps working before it is applied.
  if (error && mentionsMissingColumn(error.message)) {
    ({ data, error } = await attempt(minimalPayload(input)));
  }
  if (error) throw new Error(error.message);
  return String((data as Row | null)?.["id"] ?? existingId ?? "");
}

export async function deleteArtistPost(postId: string) {
  const { error } = await sb.from("posts").delete().eq("id", postId);
  if (error) throw new Error(error.message);
}

export const artistOwnPostsQuery = (identity: ArtistIdentity | null) => ({
  queryKey: ["artist-own-posts", identity?.userId, identity?.artistId],
  enabled: !!identity,
  queryFn: async (): Promise<Row[]> => {
    if (!identity) return [];
    return q<Row[]>(sb.from("posts").select("*").eq("artist_id", identity.artistId).order("created_at", { ascending: false }).limit(60));
  },
  staleTime: 10_000,
});

export async function uploadArtistMedia(file: File, userId: string): Promise<string> {
  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `artist-updates/${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage.from("media").upload(path, file, {
    cacheControl: "31536000",
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) throw new Error(error.message);
  const signed = await sb.storage.from("media").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
  if (signed.error || !signed.data?.signedUrl) throw new Error(signed.error?.message ?? "Could not create a link for the upload");
  return signed.data.signedUrl;
}

/* ------------------------------------------------------------------ *
 * Artist identity (which member is signed in)
 * ------------------------------------------------------------------ */

export type ArtistIdentity = {
  userId: string;
  artistId: number;
  member: OfficialMember;
  artistName: string;
  avatar: string | null;
  coverImage: string | null;
  socials: unknown;
};

/**
 * Resolves the signed-in account to an official artist through `artist_accounts`.
 * Returns null when the account is not linked (the studio then explains how to link it).
 */
export async function resolveArtistIdentity(userId: string): Promise<ArtistIdentity | null> {
  const link = await sb.from("artist_accounts").select("artist_id").eq("user_id", userId).maybeSingle();
  if (link.error) return null;
  const artistId = Number((link.data as Row | null)?.["artist_id"] ?? 0);
  if (!artistId) return null;

  const artist = await q<Row | null>(sb.from("artists").select("*").eq("id", artistId).maybeSingle());
  const member = officialMemberOf(artist);
  if (!artist || !member) return null;
  return {
    userId,
    artistId,
    member,
    artistName: String(artist["stage_name"] || artist["name"] || member),
    avatar: (artist["profile_image"] as string | null) ?? null,
    coverImage: (artist["cover_image"] as string | null) ?? null,
    socials: artist["socials"] ?? null,
  };
}

export const artistIdentityQuery = (userId: string | undefined) => ({
  queryKey: ["artist-identity", userId],
  enabled: !!userId,
  queryFn: async (): Promise<ArtistIdentity | null> => (userId ? resolveArtistIdentity(userId) : null),
  staleTime: 30_000,
});

export async function updateArtistProfile(artistId: number, patch: { profile_image?: string; cover_image?: string; socials?: unknown }) {
  const { error } = await sb.from("artists").update(patch).eq("id", artistId);
  if (error) throw new Error(error.message);
}

/** True when this post row belongs to the signed-in artist and may be edited or deleted. */
export function canManageArtistPost(post: Row, identity: ArtistIdentity | null, isAdmin: boolean): boolean {
  if (isAdmin) return true;
  if (!identity) return false;
  return Number(post["artist_id"]) === identity.artistId && String(post["user_id"] ?? "") === identity.userId;
}

export { AUTHOR_COLUMNS };
