import { createFileRoute, Link, Outlet, useMatchRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { sb, errMsg } from "@/lib/db";
import { PageHeader, Container, Empty, Loading, SectionTitle, Badge } from "@/components/site/ui";
import { dateTime } from "@/lib/format";
import { meta } from "@/lib/seo";
import {
  FEED_CATEGORIES,
  createPost,
  deletePost,
  fetchFeed,
  filterByCategory,
  sharePost,
  togglePostLike,
  uploadPostImage,
  type FeedCategoryId,
  type FeedPost,
} from "@/lib/community";
import { npcById, readNpcActivity } from "@/lib/npc";
import { CommentThread } from "@/components/site/CommentThread";
import { SimulatedLikes } from "@/components/site/SimulatedLikes";

export const Route = createFileRoute("/community")({
  head: () => meta("Community", "The official ZONÉ community feed — posts, reactions, comments and official announcements."),
  component: CommunityRoute,
});

/**
 * The feed and the single-post page share the /community path.
 * Without an <Outlet /> the child route /community/$postId can never render,
 * so a post link showed the feed while the post page (and its comments
 * section) stayed unreachable. Same pattern as /announcements and /artists.
 */
function CommunityRoute() {
  const match = useMatchRoute();
  if (match({ to: "/community/$postId", fuzzy: true })) return <Outlet />;
  return <CommunityPage />;
}

function useSessionUserId() {
  const { data } = useQuery({
    queryKey: ["session-user-id"],
    queryFn: async () => {
      const { data: auth } = await sb.auth.getUser();
      return auth.user?.id ?? null;
    },
  });
  return data ?? null;
}

function Avatar({ name, src }: { name: string; src: string | null }) {
  if (src) {
    return <img src={src} alt="" className="h-9 w-9 shrink-0 rounded-full border border-border object-cover" loading="lazy" />;
  }
  return (
    <span
      aria-hidden
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-secondary text-[11px] font-bold uppercase text-foreground"
    >
      {name.slice(0, 2)}
    </span>
  );
}

function badgeTone(post: FeedPost): "open" | "soon" | "default" {
  if (post.badge === "Artist") return "open";
  if (post.badge === "Official") return "soon";
  return "default";
}

function CommunityPage() {
  const client = useQueryClient();
  const userId = useSessionUserId();
  const [category, setCategory] = useState<FeedCategoryId>("for-you");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [openComments, setOpenComments] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const feed = useQuery({ queryKey: ["community-feed", userId], queryFn: () => fetchFeed(userId) });
  const npc = useQuery({ queryKey: ["npc-activity-feed"], queryFn: readNpcActivity });

  const posts = filterByCategory(feed.data ?? [], category);
  const activeCategory = FEED_CATEGORIES.find((item) => item.id === category);

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!userId) {
      setError("Please sign in to post in the community.");
      return;
    }
    if (content.trim().length < 2) {
      setError("Write something before posting.");
      return;
    }
    setBusy(true);
    try {
      let imageUrl: string | null = null;
      if (file) imageUrl = await uploadPostImage(userId, file);
      await createPost({ userId, content, imageUrl });
      setContent("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      setNotice("Your post is live in the community feed.");
      await client.invalidateQueries({ queryKey: ["community-feed"] });
    } catch (caught) {
      setError(errMsg(caught));
    } finally {
      setBusy(false);
    }
  }

  async function react(post: FeedPost) {
    if (!userId) {
      setError("Please sign in to react to posts.");
      return;
    }
    setError(null);
    try {
      await togglePostLike(post.id, userId, post.likedByMe);
      await client.invalidateQueries({ queryKey: ["community-feed"] });
    } catch (caught) {
      setError(errMsg(caught));
    }
  }

  async function share(post: FeedPost) {
    setError(null);
    const result = await sharePost(post.id);
    setNotice(result.copied ? "Share link copied to your clipboard." : `Share this post: ${result.url}`);
  }

  async function remove(post: FeedPost) {
    if (!window.confirm("Delete this post and its comments? This cannot be undone.")) return;
    setError(null);
    try {
      await deletePost(post.id);
      await client.invalidateQueries({ queryKey: ["community-feed"] });
      setNotice("Post deleted.");
    } catch (caught) {
      setError(errMsg(caught));
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Community"
        title="ZONÉ Community"
        subtitle="The official global fan feed. Verified members are marked in the community."
      />
      <Container>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
          <div className="space-y-4">
            <form onSubmit={publish} className="rounded-lg border border-border p-4">
              <SectionTitle title="Share with the fandom" eyebrow="New post" />
              {userId ? (
                <>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={3}
                    maxLength={2000}
                    placeholder="What are you looking forward to on the tour?"
                    aria-label="Post content"
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="cursor-pointer rounded-md border border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-widest">
                        Attach image
                        <input
                          ref={fileRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          aria-label="Attach an image"
                          className="sr-only"
                          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        />
                      </label>
                      {file ? <span className="max-w-[12rem] truncate text-[11px] uppercase tracking-widest text-muted-foreground">{file.name}</span> : null}
                      <span className="text-[11px] uppercase tracking-widest text-muted-foreground">{content.length}/2000</span>
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-md bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground disabled:opacity-60"
                    >
                      {busy ? "Posting…" : "Post"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">Sign in to post, like and comment.</span>
                  <Link to="/auth" className="rounded-md bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">
                    Sign in
                  </Link>
                </div>
              )}
              {error ? <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p> : null}
              {notice ? <p className="mt-3 rounded-md border border-success/40 bg-success/10 p-3 text-sm text-success">{notice}</p> : null}
            </form>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Feed categories">
              {FEED_CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={category === item.id}
                  onClick={() => setCategory(item.id)}
                  className={
                    category === item.id
                      ? "rounded-full bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground"
                      : "rounded-full border border-border px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground hover:text-foreground"
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
            {activeCategory ? <p className="text-xs text-muted-foreground">{activeCategory.hint}</p> : null}

            {feed.isLoading ? (
              <Loading label="Loading the community feed" />
            ) : feed.error ? (
              <Empty title="The feed could not be loaded" body={errMsg(feed.error)} />
            ) : posts.length === 0 ? (
              <Empty
                title="Nothing here yet"
                body={
                  category === "official"
                    ? "Official announcements appear here automatically when the team publishes a release, tour, shop drop or news item."
                    : "Be the first to post in this category."
                }
              />
            ) : (
              <ul className="space-y-3">
                {posts.map((post) => (
                  <li key={post.id} className="rounded-lg border border-border p-4">
                    <div className="flex items-start gap-3">
                      <Avatar name={post.authorName} src={post.authorAvatar} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {post.badge === "Artist" && post.artistId != null ? (
                            <Link to="/artists/$id" params={{ id: String(post.artistId) }} className="text-sm font-semibold hover:text-primary">
                              {post.authorName}
                            </Link>
                          ) : (
                            <span className="text-sm font-semibold">{post.authorName}</span>
                          )}
                          {post.authorHandle ? <span className="text-[11px] uppercase tracking-widest text-muted-foreground">{post.authorHandle}</span> : null}
                          <Badge tone={badgeTone(post)}>{post.badge}</Badge>
                          {post.officialKind ? <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{post.officialKind}</span> : null}
                        </div>

                        <Link to="/community/$postId" params={{ postId: post.id }} className="mt-2 block">
                          {post.officialTitle ? (
                            <p className="text-sm font-semibold">{post.officialTitle}</p>
                          ) : null}
                          <p
                            className={`whitespace-pre-line break-words text-sm hover:text-foreground/80 ${post.officialTitle ? "mt-1" : ""}`}
                          >
                            {post.officialBody ?? post.content}
                          </p>
                          {post.officialLink ? (
                            <span className="mt-2 inline-block text-[11px] font-semibold uppercase tracking-widest text-primary">
                              View {post.officialKind === "merch" ? "product" : "release"}
                            </span>
                          ) : null}
                          {post.imageUrl ? (
                            <img
                              src={post.imageUrl}
                              alt="Post attachment"
                              loading="lazy"
                              className="mt-3 max-h-96 w-full rounded-md border border-border object-cover"
                            />
                          ) : null}
                        </Link>

                        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] uppercase tracking-widest text-muted-foreground">
                          <button
                            type="button"
                            onClick={() => void react(post)}
                            aria-pressed={post.likedByMe}
                            className={post.likedByMe ? "font-semibold text-primary" : "hover:text-foreground"}
                          >
                            {post.likedByMe ? "♥" : "♡"} {post.likes}
                          </button>
                          <SimulatedLikes count={post.simulatedLikes} />
                          <button
                            type="button"
                            onClick={() => setOpenComments((current) => (current === post.id ? null : post.id))}
                            aria-expanded={openComments === post.id}
                            aria-label={`Comments ${post.comments} on this post`}
                            className={
                              openComments === post.id ? "font-semibold text-primary" : "hover:text-foreground"
                            }
                          >
                            Comments {post.comments}
                          </button>
                          <button type="button" onClick={() => void share(post)} className="hover:text-foreground">
                            Share
                          </button>
                          {post.isMine ? (
                            <button type="button" onClick={() => void remove(post)} className="text-destructive">
                              Delete
                            </button>
                          ) : null}
                          <span className="ml-auto normal-case tracking-normal">
                            {post.announcementAt ? `Announced ${dateTime(post.announcementAt)}` : dateTime(post.createdAt)}
                          </span>
                        </div>

                        {openComments === post.id ? (
                          <CommentThread postId={post.id} userId={userId} />
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {(npc.data ?? []).length > 0 ? (
              <section className="rounded-lg border border-dashed border-border p-4">
                <SectionTitle
                  title="Simulated fan activity"
                  eyebrow="NPC accounts — not real users"
                  action={<Badge tone="soon">Simulated</Badge>}
                />
                <ul className="space-y-3">
                  {(npc.data ?? []).slice(0, 6).map((row) => {
                    const npcAccount = npcById(row.npcId);
                    return (
                      <li key={row.id} className="flex items-start gap-3">
                        <span
                          aria-hidden
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[10px] font-bold uppercase text-white"
                          style={{ backgroundColor: npcAccount?.accent ?? "#52525b" }}
                        >
                          {(npcAccount?.displayName ?? "NPC").slice(0, 2)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold">
                            {npcAccount?.displayName ?? "Simulated fan"}{" "}
                            <span className="font-normal uppercase tracking-widest text-muted-foreground">@{npcAccount?.username ?? row.npcId}</span>
                          </p>
                          <p className="break-words text-sm text-muted-foreground">{row.message}</p>
                          <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                            simulated · {row.likes} likes · {row.shares} shares
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
          </div>

          <aside className="space-y-4">
            <div className="rounded-lg border border-border p-5">
              <SectionTitle title="Community guidelines" eyebrow="Please read" />
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li>Be respectful to other fans and to the artist.</li>
                <li>No leaks, resale of tickets or impersonation.</li>
                <li>Posts can be removed by the CM ENTERTAINMENT team.</li>
              </ul>
            </div>
            <div className="rounded-lg border border-border p-5">
              <SectionTitle title="Membership" eyebrow="Get verified" />
              <p className="text-sm text-muted-foreground">Fanclub members get presale windows and member-only drops.</p>
              <div className="mt-3 flex items-center gap-2">
                <Badge tone="soon">Presale access</Badge>
                <Badge tone="open">Member card</Badge>
              </div>
              <Link to="/membership" className="mt-4 block rounded-md border border-border px-4 py-2 text-center text-[11px] font-semibold uppercase tracking-widest">
                View membership
              </Link>
            </div>
          </aside>
        </div>
      </Container>
    </>
  );
}
