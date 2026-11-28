import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { sb, errMsg } from "@/lib/db";
import { PageHeader, Container, Empty, Loading, SectionTitle, Badge } from "@/components/site/ui";
import { dateTime } from "@/lib/format";
import { meta } from "@/lib/seo";
import {
  addComment,
  deleteComment,
  editComment,
  fetchComments,
  fetchPost,
  sharePost,
  toggleCommentLike,
  togglePostLike,
  type PostComment,
} from "@/lib/community";

export const Route = createFileRoute("/community/$postId")({
  head: () => meta("Community post", "Read the full ZONÉ community conversation."),
  component: PostDetail,
});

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
  if (src) return <img src={src} alt="" className="h-8 w-8 shrink-0 rounded-full border border-border object-cover" loading="lazy" />;
  return (
    <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border bg-secondary text-[10px] font-bold uppercase">
      {name.slice(0, 2)}
    </span>
  );
}

type CommentNodeProps = {
  comment: PostComment;
  userId: string | null;
  depth: number;
  onChanged: () => Promise<void>;
  onError: (message: string) => void;
};

function CommentNode({ comment, userId, depth, onChanged, onError }: CommentNodeProps) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(comment.content);
  const [busy, setBusy] = useState(false);

  async function submitReply(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) {
      onError("Sign in to reply to comments.");
      return;
    }
    if (replyText.trim().length < 1) return;
    setBusy(true);
    try {
      await addComment({ postId: comment.postId, userId, content: replyText, parentId: comment.id });
      setReplyText("");
      setReplyOpen(false);
      await onChanged();
    } catch (caught) {
      onError(errMsg(caught));
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    if (editText.trim().length < 1) return;
    setBusy(true);
    try {
      await editComment({
        commentId: comment.id,
        postId: comment.postId,
        userId,
        parentId: comment.parentId,
        content: editText,
        hasReplies: comment.replies.length > 0,
      });
      setEditing(false);
      await onChanged();
    } catch (caught) {
      onError(errMsg(caught));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this comment? Replies to it stay visible.")) return;
    setBusy(true);
    try {
      await deleteComment(comment.id);
      await onChanged();
    } catch (caught) {
      onError(errMsg(caught));
    } finally {
      setBusy(false);
    }
  }

  async function like() {
    if (!userId) {
      onError("Sign in to react to comments.");
      return;
    }
    try {
      await toggleCommentLike(comment.id, userId);
      await onChanged();
    } catch (caught) {
      onError(
        `Comment reactions are stored in the site settings table, which only administrators can write. ${errMsg(caught)}`,
      );
    }
  }

  return (
    <li className={depth > 0 ? "border-l border-border pl-4" : ""}>
      <div className="flex items-start gap-3 py-3">
        <Avatar name={comment.authorName} src={comment.authorAvatar} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">{comment.authorName}</span>
            {comment.authorHandle ? <span className="text-[11px] uppercase tracking-widest text-muted-foreground">{comment.authorHandle}</span> : null}
            <Badge tone="default">Fan</Badge>
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{dateTime(comment.createdAt)}</span>
          </div>

          {editing ? (
            <form onSubmit={saveEdit} className="mt-2">
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={2}
                aria-label="Edit comment"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
              <div className="mt-2 flex gap-2">
                <button type="submit" disabled={busy} className="rounded-md bg-primary px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-primary-foreground disabled:opacity-60">
                  Save
                </button>
                <button type="button" onClick={() => { setEditing(false); setEditText(comment.content); }} className="rounded-md border border-border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest">
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-1 whitespace-pre-line break-words text-sm">{comment.content}</p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-4 text-[10px] uppercase tracking-widest text-muted-foreground">
            <button type="button" onClick={() => void like()} aria-pressed={comment.likedByMe} className={comment.likedByMe ? "font-semibold text-primary" : "hover:text-foreground"}>
              {comment.likedByMe ? "♥" : "♡"} {comment.likes}
            </button>
            <button type="button" onClick={() => setReplyOpen((open) => !open)} className="hover:text-foreground">
              Reply
            </button>
            {comment.isMine ? (
              <>
                <button type="button" onClick={() => setEditing(true)} className="hover:text-foreground">
                  Edit
                </button>
                <button type="button" onClick={() => void remove()} className="text-destructive">
                  Delete
                </button>
              </>
            ) : null}
            {comment.replies.length > 0 ? <span>{comment.replies.length} replies</span> : null}
          </div>

          {replyOpen ? (
            <form onSubmit={submitReply} className="mt-3">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                rows={2}
                placeholder={`Reply to ${comment.authorName}`}
                aria-label="Reply"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
              <div className="mt-2 flex gap-2">
                <button type="submit" disabled={busy} className="rounded-md bg-primary px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-primary-foreground disabled:opacity-60">
                  {busy ? "Sending…" : "Send reply"}
                </button>
                <button type="button" onClick={() => setReplyOpen(false)} className="rounded-md border border-border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest">
                  Cancel
                </button>
              </div>
            </form>
          ) : null}

          {comment.replies.length > 0 ? (
            <ul className="mt-2 space-y-1">
              {comment.replies.map((reply) => (
                <CommentNode
                  key={reply.id}
                  comment={reply}
                  userId={userId}
                  depth={depth + 1}
                  onChanged={onChanged}
                  onError={onError}
                />
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </li>
  );
}

function PostDetail() {
  const { postId } = Route.useParams();
  const client = useQueryClient();
  const userId = useSessionUserId();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [visibleRoots, setVisibleRoots] = useState(5);

  const post = useQuery({ queryKey: ["community-post", postId, userId], queryFn: () => fetchPost(postId, userId) });
  const comments = useQuery({ queryKey: ["community-comments", postId, userId], queryFn: () => fetchComments(postId, userId) });

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["community-comments"] }),
      client.invalidateQueries({ queryKey: ["community-feed"] }),
      client.invalidateQueries({ queryKey: ["community-post"] }),
    ]);
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!userId) {
      setError("Sign in to join the conversation.");
      return;
    }
    if (draft.trim().length < 1) {
      setError("Write a comment before sending.");
      return;
    }
    setBusy(true);
    try {
      await addComment({ postId, userId, content: draft });
      setDraft("");
      setNotice("Comment posted.");
      await refresh();
    } catch (caught) {
      setError(errMsg(caught));
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    const result = await sharePost(postId);
    setNotice(result.copied ? "Share link copied to your clipboard." : `Share this post: ${result.url}`);
  }

  const roots = comments.data ?? [];
  const shown = roots.slice(0, visibleRoots);
  const totalComments = roots.reduce((sum, root) => sum + 1 + root.replies.length, 0);

  return (
    <>
      <PageHeader eyebrow="Community" title="Post" subtitle="Read the full conversation and join in." />
      <Container>
        <div className="mx-auto max-w-3xl space-y-6">
          <Link to="/community" className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground hover:text-foreground">
            ← Back to the feed
          </Link>

          {post.isLoading ? (
            <Loading label="Loading the post" />
          ) : post.error ? (
            <Empty title="This post could not be loaded" body={errMsg(post.error)} />
          ) : !post.data ? (
            <Empty title="Post not found" body="It may have been deleted by its author or the site team." />
          ) : (
            <article className="rounded-lg border border-border p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold">{post.data.authorName}</span>
                {post.data.authorHandle ? <span className="text-[11px] uppercase tracking-widest text-muted-foreground">{post.data.authorHandle}</span> : null}
                <Badge tone={post.data.badge === "Artist" ? "open" : post.data.badge === "Official" ? "soon" : "default"}>{post.data.badge}</Badge>
                <span className="ml-auto text-[10px] uppercase tracking-widest text-muted-foreground">{dateTime(post.data.createdAt)}</span>
              </div>
              <p className="mt-3 whitespace-pre-line break-words text-sm">{post.data.content}</p>
              {post.data.imageUrl ? (
                <img src={post.data.imageUrl} alt="Post attachment" loading="lazy" className="mt-3 max-h-[32rem] w-full rounded-md border border-border object-cover" />
              ) : null}
              <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] uppercase tracking-widest text-muted-foreground">
                <button
                  type="button"
                  onClick={async () => {
                    if (!userId) {
                      setError("Sign in to react to posts.");
                      return;
                    }
                    try {
                      await togglePostLike(postId, userId, post.data?.likedByMe ?? false);
                      await refresh();
                    } catch (caught) {
                      setError(errMsg(caught));
                    }
                  }}
                  aria-pressed={post.data.likedByMe}
                  className={post.data.likedByMe ? "font-semibold text-primary" : "hover:text-foreground"}
                >
                  {post.data.likedByMe ? "♥" : "♡"} {post.data.likes}
                </button>
                <span>{totalComments} comments</span>
                <button type="button" onClick={() => void share()} className="hover:text-foreground">
                  Share
                </button>
              </div>
            </article>
          )}

          <section className="rounded-lg border border-border p-5">
            <SectionTitle title="Comments" eyebrow={`${totalComments} total`} />
            <form onSubmit={submitComment}>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={3}
                maxLength={1500}
                placeholder={userId ? "Add to the conversation…" : "Sign in to comment"}
                aria-label="Write a comment"
                disabled={!userId}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm disabled:opacity-60"
              />
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{draft.length}/1500</span>
                {userId ? (
                  <button type="submit" disabled={busy} className="rounded-md bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground disabled:opacity-60">
                    {busy ? "Sending…" : "Comment"}
                  </button>
                ) : (
                  <Link to="/auth" className="rounded-md bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">
                    Sign in
                  </Link>
                )}
              </div>
              {error ? <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p> : null}
              {notice ? <p className="mt-3 rounded-md border border-success/40 bg-success/10 p-3 text-sm text-success">{notice}</p> : null}
            </form>

            {comments.isLoading ? (
              <Loading label="Loading comments" />
            ) : comments.error ? (
              <Empty title="Comments could not be loaded" body={errMsg(comments.error)} />
            ) : roots.length === 0 ? (
              <Empty title="No comments yet" body="Start the conversation above." />
            ) : (
              <>
                <ul className="mt-4 divide-y divide-border">
                  {shown.map((comment) => (
                    <CommentNode
                      key={comment.id}
                      comment={comment}
                      userId={userId}
                      depth={0}
                      onChanged={refresh}
                      onError={setError}
                    />
                  ))}
                </ul>
                {roots.length > visibleRoots ? (
                  <button
                    type="button"
                    onClick={() => setVisibleRoots((count) => count + 5)}
                    className="mt-4 w-full rounded-md border border-border px-4 py-2 text-[11px] font-semibold uppercase tracking-widest"
                  >
                    Load more comments ({roots.length - visibleRoots} left)
                  </button>
                ) : null}
              </>
            )}
          </section>
        </div>
      </Container>
    </>
  );
}
