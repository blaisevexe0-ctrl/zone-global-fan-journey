import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { sb, errMsg } from "@/lib/db";
import { q, type Row } from "@/lib/queries";
import { PageHeader, Container, Empty, Loading, SectionTitle, Badge } from "@/components/site/ui";
import { dateTime } from "@/lib/format";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/community")({
  head: () => meta("Community", "The official ZONÉ community feed — post, react and connect with fans worldwide."),
  component: CommunityPage,
});

function CommunityPage() {
  const client = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void sb.auth.getUser().then((res: { data: { user: { id: string } | null } }) => {
      if (alive) setUserId(res.data.user?.id ?? null);
    });
    return () => {
      alive = false;
    };
  }, []);

  const posts = useQuery({
    queryKey: ["community-posts"],
    queryFn: () => q<Row[]>(sb.from("posts").select("*").order("created_at", { ascending: false }).limit(50)),
  });

  const likes = useQuery({
    queryKey: ["community-likes"],
    queryFn: () => q<Row[]>(sb.from("likes").select("post_id,user_id")),
  });

  const likeCount = new Map<string, number>();
  const mine = new Set<string>();
  for (const like of (likes.data ?? []) as Row[]) {
    const postId = String(like["post_id"] ?? "");
    likeCount.set(postId, (likeCount.get(postId) ?? 0) + 1);
    if (userId && String(like["user_id"] ?? "") === userId) mine.add(postId);
  }

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!userId) {
      setError("Please sign in to post in the community.");
      return;
    }
    if (content.trim().length < 2) {
      setError("Write something before posting.");
      return;
    }
    setBusy(true);
    const { error: insertError } = await sb.from("posts").insert({
      user_id: userId,
      content: content.trim(),
      status: "published",
      artist_id: null,
    });
    setBusy(false);
    if (insertError) {
      setError(errMsg(insertError));
      return;
    }
    setContent("");
    void client.invalidateQueries({ queryKey: ["community-posts"] });
  }

  async function toggleLike(postId: string) {
    if (!userId) {
      setError("Please sign in to react to posts.");
      return;
    }
    setError(null);
    if (mine.has(postId)) {
      const { error: deleteError } = await sb.from("likes").delete().eq("post_id", postId).eq("user_id", userId);
      if (deleteError) setError(errMsg(deleteError));
    } else {
      const { error: likeError } = await sb.from("likes").insert({ post_id: postId, user_id: userId });
      if (likeError) setError(errMsg(likeError));
    }
    void client.invalidateQueries({ queryKey: ["community-likes"] });
  }

  async function removePost(postId: string) {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    const { error: deleteError } = await sb.from("posts").delete().eq("id", postId);
    if (deleteError) {
      setError(errMsg(deleteError));
      return;
    }
    void client.invalidateQueries({ queryKey: ["community-posts"] });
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
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="text-[11px] uppercase tracking-widest text-muted-foreground">{content.length}/2000</span>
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
                  <span className="text-muted-foreground">Sign in to post and react.</span>
                  <Link to="/auth" className="rounded-md bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">
                    Sign in
                  </Link>
                </div>
              )}
              {error ? <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p> : null}
            </form>

            {posts.isLoading ? (
              <Loading label="Loading the community feed" />
            ) : posts.error ? (
              <Empty title="The feed could not be loaded" body="Please refresh the page and try again." />
            ) : (posts.data ?? []).length === 0 ? (
              <Empty title="No posts yet" body="Be the first to post in the ZONÉ community." />
            ) : (
              <ul className="space-y-3">
                {(posts.data ?? []).map((post) => {
                  const postId = String(post["id"]);
                  const isOwner = userId && String(post["user_id"] ?? "") === userId;
                  const liked = mine.has(postId);
                  return (
                    <li key={postId} className="rounded-lg border border-border p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                            {String(post["artist_id"] ?? "") ? "ZONÉ Official" : isOwner ? "You" : "Community member"}
                          </p>
                          <p className="mt-1 whitespace-pre-line break-words text-sm">{String(post["content"] ?? "")}</p>
                        </div>
                        {isOwner ? (
                          <button
                            type="button"
                            onClick={() => removePost(postId)}
                            className="shrink-0 text-[11px] font-semibold uppercase tracking-widest text-destructive"
                          >
                            Delete
                          </button>
                        ) : null}
                      </div>
                      <div className="mt-3 flex items-center gap-4 text-[11px] uppercase tracking-widest text-muted-foreground">
                        <button type="button" onClick={() => toggleLike(postId)} className={liked ? "font-semibold text-primary" : "hover:text-foreground"}>
                          {liked ? "♥" : "♡"} {likeCount.get(postId) ?? 0}
                        </button>
                        <span>{dateTime(post["created_at"])}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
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
              <p className="text-sm text-muted-foreground">
                Fanclub members get presale windows and member-only drops.
              </p>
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
