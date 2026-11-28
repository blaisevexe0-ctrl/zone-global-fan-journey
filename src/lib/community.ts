import { sb } from "./db";
import { q, type Row } from "./queries";
import { readSetting, writeSetting } from "./settings";
import { simulatedLikesForEntry } from "./simulated-likes";

/* ------------------------------------------------------------------ *
 * Community feed, comments and reactions.
 * Uses the existing tables: posts, comments, likes, profiles, artists.
 * Official (auto-published) entries are tagged in site_settings so the
 * feed can separate artist posts, fan discussions and announcements
 * without changing the posts schema.
 * ------------------------------------------------------------------ */

export type FeedCategoryId = "for-you" | "artist" | "fans" | "official" | "trending";

export const FEED_CATEGORIES: { id: FeedCategoryId; label: string; hint: string }[] = [
  { id: "for-you", label: "For You", hint: "Everything from ZONÉ and the fandom" },
  { id: "artist", label: "Artist Posts", hint: "Updates published by the artist" },
  { id: "fans", label: "Fan Discussions", hint: "Conversations started by fans" },
  { id: "official", label: "Official Announcements", hint: "Releases, tours, shop drops and news" },
  { id: "trending", label: "Trending", hint: "Most liked and most discussed right now" },
];

export type PostBadge = "Artist" | "Official" | "Fan";

export type OfficialEntry = {
  postId: string;
  kind: string;
  title: string;
  refId: string | null;
  createdAt: string;
  body?: string | null;
  link?: string | null;
  imageUrl?: string | null;
  /**
   * Labelled simulated like baseline for announcements published after the
   * feature shipped. Absent on older entries, which therefore render unchanged.
   */
  simulatedLikes?: number | null;
};

export type FeedPost = {
  id: string;
  content: string;
  imageUrl: string | null;
  createdAt: string | null;
  artistId: number | null;
  artistName: string | null;
  authorName: string;
  authorHandle: string | null;
  authorAvatar: string | null;
  badge: PostBadge;
  officialKind: string | null;
  /** Announcement fields for auto-published release and shop posts. */
  officialTitle: string | null;
  officialBody: string | null;
  officialLink: string | null;
  announcementAt: string | null;
  likes: number;
  /** Simulated baseline shown separately from the real fan like count. */
  simulatedLikes: number;
  comments: number;
  likedByMe: boolean;
  isMine: boolean;
};

export type PostComment = {
  id: string;
  postId: string;
  parentId: string | null;
  content: string;
  createdAt: string | null;
  authorName: string;
  authorHandle: string | null;
  authorAvatar: string | null;
  isMine: boolean;
  likes: number;
  likedByMe: boolean;
  replies: PostComment[];
};

const OFFICIAL_KEY = "community.official";
const COMMENT_LIKES_KEY = "community.comment_likes";
const HIDDEN_STATUS = new Set(["draft", "hidden", "rejected", "archived"]);

/**
 * Older official entries stored only a title, so the announcement description
 * and link are recovered from the post content: title, blank line, body, link.
 */
export function splitOfficialContent(content: string): {
  title: string;
  body: string;
  link: string | null;
} {
  const lines = content.split("\n");
  let index = 0;
  while (index < lines.length && !(lines[index] ?? "").trim()) index += 1;
  const title = (lines[index] ?? "").trim();
  const rest = lines.slice(index + 1);
  while (rest.length > 0 && !(rest[rest.length - 1] ?? "").trim()) rest.pop();
  const last = (rest[rest.length - 1] ?? "").trim();
  let link: string | null = null;
  if (last && (/^https?:\/\//i.test(last) || last.startsWith("/"))) {
    link = last;
    rest.pop();
  }
  return { title, body: rest.join("\n").trim(), link };
}

export async function readOfficialEntries(): Promise<OfficialEntry[]> {
  const rows = await readSetting<OfficialEntry[]>(OFFICIAL_KEY, []);
  return Array.isArray(rows) ? rows.filter((r) => r && typeof r.postId === "string") : [];
}

export async function tagOfficialPost(entry: OfficialEntry): Promise<void> {
  const rows = await readOfficialEntries();
  if (rows.some((r) => r.postId === entry.postId)) return;
  await writeSetting(OFFICIAL_KEY, [entry, ...rows].slice(0, 400));
}

function profileName(profile: Row | undefined, fallback: string): string {
  if (!profile) return fallback;
  const name = String(profile["full_name"] ?? profile["username"] ?? "").trim();
  return name || fallback;
}

function profileHandle(profile: Row | undefined): string | null {
  const username = profile ? String(profile["username"] ?? "").trim() : "";
  return username ? `@${username}` : null;
}

function profileAvatar(profile: Row | undefined): string | null {
  const avatar = profile ? String(profile["avatar_url"] ?? "").trim() : "";
  return avatar || null;
}

function artistLabel(artist: Row | undefined): string | null {
  if (!artist) return null;
  const label = String(artist["stage_name"] ?? artist["name"] ?? "").trim();
  return label || null;
}

async function loadProfiles(authenticated: boolean): Promise<Map<string, Row>> {
  const map = new Map<string, Row>();
  if (!authenticated) return map;
  try {
    const rows = await q<Row[]>(sb.from("profiles").select("id,username,full_name,avatar_url"));
    for (const row of rows) map.set(String(row["id"]), row);
  } catch {
    /* profiles are not readable anonymously — names fall back to "ZONÉ fan" */
  }
  return map;
}

export async function fetchFeed(userId: string | null): Promise<FeedPost[]> {
  const [posts, likes, comments, artists, official, profiles] = await Promise.all([
    q<Row[]>(
      sb
        .from("posts")
        .select("id,user_id,artist_id,content,image_url,status,created_at")
        .order("created_at", { ascending: false })
        .limit(200),
    ),
    q<Row[]>(sb.from("likes").select("post_id,user_id")),
    q<Row[]>(sb.from("comments").select("post_id")),
    q<Row[]>(sb.from("artists").select("id,name,stage_name,profile_image")),
    readOfficialEntries(),
    loadProfiles(Boolean(userId)),
  ]);

  const artistById = new Map<number, Row>();
  for (const artist of artists) artistById.set(Number(artist["id"]), artist);

  const likeCount = new Map<string, number>();
  const likedByMe = new Set<string>();
  for (const like of likes) {
    const postId = String(like["post_id"] ?? "");
    if (!postId) continue;
    likeCount.set(postId, (likeCount.get(postId) ?? 0) + 1);
    if (userId && String(like["user_id"] ?? "") === userId) likedByMe.add(postId);
  }

  const commentCount = new Map<string, number>();
  for (const comment of comments) {
    const postId = String(comment["post_id"] ?? "");
    if (!postId) continue;
    commentCount.set(postId, (commentCount.get(postId) ?? 0) + 1);
  }

  const officialByPost = new Map<string, OfficialEntry>();
  for (const entry of official) officialByPost.set(entry.postId, entry);

  const mapped: FeedPost[] = [];
  for (const post of posts) {
    const status = String(post["status"] ?? "published").toLowerCase();
    if (HIDDEN_STATUS.has(status)) continue;
    const id = String(post["id"]);
    const authorId = post["user_id"] ? String(post["user_id"]) : null;
    const artistId = post["artist_id"] == null ? null : Number(post["artist_id"]);
    const artist = artistId == null ? undefined : artistById.get(artistId);
    const profile = authorId ? profiles.get(authorId) : undefined;
    const officialEntry = officialByPost.get(id);
    const fallback = officialEntry ? splitOfficialContent(String(post["content"] ?? "")) : null;

    let badge: PostBadge = "Fan";
    if (officialEntry) badge = "Official";
    else if (artistId != null) badge = "Artist";

    const authorName =
      badge === "Official"
        ? "ZONÉ Official"
        : badge === "Artist"
          ? (artistLabel(artist) ?? "ZONÉ")
          : profileName(profile, "ZONÉ fan");

    mapped.push({
      id,
      content: String(post["content"] ?? ""),
      imageUrl: post["image_url"] ? String(post["image_url"]) : null,
      createdAt: post["created_at"] ? String(post["created_at"]) : null,
      artistId,
      artistName: artistLabel(artist),
      authorName,
      authorHandle: badge === "Fan" ? profileHandle(profile) : badge === "Artist" ? (artist ? `@${String(artist["slug"] ?? artist["id"])}` : null) : "@zone",
      authorAvatar: badge === "Fan" ? profileAvatar(profile) : badge === "Artist" ? (artist?.["profile_image"] ? String(artist["profile_image"]) : null) : null,
      badge,
      officialKind: officialEntry?.kind ?? null,
      officialTitle: officialEntry ? officialEntry.title?.trim() || fallback?.title || null : null,
      officialBody: officialEntry ? officialEntry.body?.trim() || fallback?.body || null : null,
      officialLink: officialEntry ? officialEntry.link?.trim() || fallback?.link || null : null,
      announcementAt: officialEntry ? officialEntry.createdAt : null,
      likes: likeCount.get(id) ?? 0,
      simulatedLikes: simulatedLikesForEntry(officialEntry),
      comments: commentCount.get(id) ?? 0,
      likedByMe: likedByMe.has(id),
      isMine: Boolean(userId && authorId === userId && !officialEntry),
    });
  }
  return mapped;
}

export function filterByCategory(posts: FeedPost[], category: FeedCategoryId): FeedPost[] {
  if (category === "for-you") return posts;
  if (category === "trending") {
    return [...posts].sort((a, b) => b.likes * 2 + b.comments - (a.likes * 2 + a.comments));
  }
  if (category === "artist") return posts.filter((p) => p.badge === "Artist");
  if (category === "official") return posts.filter((p) => p.badge === "Official");
  return posts.filter((p) => p.badge === "Fan");
}

export async function fetchPost(postId: string, userId: string | null): Promise<FeedPost | null> {
  const posts = await fetchFeed(userId);
  return posts.find((post) => post.id === postId) ?? null;
}

export async function createPost(input: {
  userId: string;
  content: string;
  imageUrl?: string | null;
  artistId?: number | null;
}): Promise<string> {
  const text = input.content.trim();
  const recent = await sb
    .from("posts")
    .select("id,content")
    .eq("user_id", input.userId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (recent.error) throw recent.error;
  const duplicate = ((recent.data ?? []) as { content: string | null }[]).some(
    (row) => String(row.content ?? "").trim() === text,
  );
  if (duplicate) {
    throw new Error("You already posted this exact message. Edit or delete the earlier post instead of sending it twice.");
  }

  const { data, error } = await sb
    .from("posts")
    .insert({
      user_id: input.userId,
      content: text,
      image_url: input.imageUrl ?? null,
      artist_id: input.artistId ?? null,
      status: "published",
    })
    .select("id")
    .maybeSingle();
  if (error) throw error;
  const id = data?.id ? String(data.id) : "";
  if (!id) throw new Error("The post was saved but no identifier was returned. Refresh the feed.");
  return id;
}

export async function togglePostLike(postId: string, userId: string, currentlyLiked: boolean): Promise<void> {
  // Read the stored row first so a double click can never add a second like
  // row (which would inflate the count) or leave one behind when unliking.
  const existing = await sb.from("likes").select("id").eq("post_id", postId).eq("user_id", userId);
  if (existing.error) throw existing.error;
  const rows = (existing.data ?? []) as { id: string }[];
  const stored = rows.length > 0;
  const shouldLike = !currentlyLiked;

  if (shouldLike && stored) return;
  if (!shouldLike && !stored) return;

  if (shouldLike) {
    const { error } = await sb.from("likes").insert({ post_id: postId, user_id: userId });
    // A unique constraint means the like is already stored — that is success.
    if (error && !/duplicate|unique/i.test(error.message ?? "")) throw error;
    return;
  }

  const { error } = await sb.from("likes").delete().eq("post_id", postId).eq("user_id", userId);
  if (error) throw error;
}

export async function deletePost(postId: string): Promise<void> {
  await sb.from("likes").delete().eq("post_id", postId);
  await sb.from("comments").delete().eq("post_id", postId);
  const { error } = await sb.from("posts").delete().eq("id", postId);
  if (error) throw error;
}

export async function fetchComments(postId: string, userId: string | null): Promise<PostComment[]> {
  const [rows, profiles, likesStore] = await Promise.all([
    q<Row[]>(
      sb
        .from("comments")
        .select("id,post_id,parent_id,user_id,content,created_at")
        .eq("post_id", postId)
        .order("created_at", { ascending: true }),
    ),
    loadProfiles(Boolean(userId)),
    readSetting<Record<string, string[]>>(COMMENT_LIKES_KEY, {}),
  ]);

  const nodes = new Map<string, PostComment>();
  for (const row of rows) {
    const id = String(row["id"]);
    const authorId = row["user_id"] ? String(row["user_id"]) : null;
    const profile = authorId ? profiles.get(authorId) : undefined;
    const voters = Array.isArray(likesStore[id]) ? likesStore[id] : [];
    nodes.set(id, {
      id,
      postId: String(row["post_id"] ?? postId),
      parentId: row["parent_id"] ? String(row["parent_id"]) : null,
      content: String(row["content"] ?? ""),
      createdAt: row["created_at"] ? String(row["created_at"]) : null,
      authorName: profileName(profile, "ZONÉ fan"),
      authorHandle: profileHandle(profile),
      authorAvatar: profileAvatar(profile),
      isMine: Boolean(userId && authorId === userId),
      likes: voters.length,
      likedByMe: Boolean(userId && voters.includes(userId)),
      replies: [],
    });
  }

  const roots: PostComment[] = [];
  for (const node of nodes.values()) {
    if (node.parentId && nodes.has(node.parentId)) nodes.get(node.parentId)?.replies.push(node);
    else roots.push(node);
  }
  return roots;
}

export async function addComment(input: {
  postId: string;
  userId: string;
  content: string;
  parentId?: string | null;
}): Promise<void> {
  const { error } = await sb.from("comments").insert({
    post_id: input.postId,
    user_id: input.userId,
    content: input.content.trim(),
    parent_id: input.parentId ?? null,
  });
  if (error) throw error;
}

export async function editComment(input: {
  commentId: string;
  postId: string;
  userId: string;
  parentId: string | null;
  content: string;
  hasReplies: boolean;
}): Promise<void> {
  const text = input.content.trim();
  const updated = await sb.from("comments").update({ content: text }).eq("id", input.commentId);
  if (!updated.error) return;
  // No UPDATE policy on comments: replace the row when it has no replies.
  if (input.hasReplies) {
    throw new Error("This comment already has replies, so it cannot be rewritten. Delete it and post a correction instead.");
  }
  const inserted = await sb.from("comments").insert({
    post_id: input.postId,
    user_id: input.userId,
    content: text,
    parent_id: input.parentId,
  });
  if (inserted.error) throw inserted.error;
  const removed = await sb.from("comments").delete().eq("id", input.commentId);
  if (removed.error) throw removed.error;
}

export async function deleteComment(commentId: string): Promise<void> {
  const { error } = await sb.from("comments").delete().eq("id", commentId);
  if (error) throw error;
}

/**
 * Comment reactions are stored in site_settings. Reading is public; writing
 * requires an administrator, so the UI reports when the reaction could not be
 * saved instead of pretending it was.
 */
export async function toggleCommentLike(
  commentId: string,
  userId: string,
): Promise<{ liked: boolean; count: number }> {
  const store = await readSetting<Record<string, string[]>>(COMMENT_LIKES_KEY, {});
  const voters = Array.isArray(store[commentId]) ? [...store[commentId]] : [];
  const index = voters.indexOf(userId);
  if (index >= 0) voters.splice(index, 1);
  else voters.push(userId);
  const next = { ...store, [commentId]: voters };
  await writeSetting(COMMENT_LIKES_KEY, next);
  return { liked: index < 0, count: voters.length };
}

export async function uploadPostImage(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Only image files can be attached to a post.");
  if (file.size > 6 * 1024 * 1024) throw new Error("Images must be smaller than 6 MB.");
  const extension = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `community/${userId}/${Date.now()}.${extension}`;
  const upload = await sb.storage.from("media").upload(path, file, {
    upsert: true,
    contentType: file.type || "image/jpeg",
  });
  if (upload.error) throw upload.error;
  const signed = await sb.storage.from("media").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
  if (signed.error) throw signed.error;
  return signed.data.signedUrl;
}

export function postPermalink(postId: string): string {
  if (typeof window === "undefined") return `/community/${postId}`;
  return `${window.location.origin}/community/${postId}`;
}

export async function sharePost(postId: string): Promise<{ copied: boolean; url: string }> {
  const url = postPermalink(postId);
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title: "ZONÉ Community", text: "Join the conversation on ZONÉ.", url });
      return { copied: false, url };
    } catch {
      /* the user dismissed the share sheet — fall through to the clipboard */
    }
  }
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(url);
      return { copied: true, url };
    } catch {
      /* clipboard blocked — the caller shows the raw link */
    }
  }
  return { copied: false, url };
}
