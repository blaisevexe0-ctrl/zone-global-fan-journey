import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { errMsg } from "@/lib/db";
import { dateTime } from "@/lib/format";
import {
  addComment,
  deleteComment,
  editComment,
  fetchComments,
  type PostComment,
} from "@/lib/community";

/* ------------------------------------------------------------------ *
 * Full comment section for a feed post: every comment is listed, fans
 * can post new comments, reply to any comment, and edit or delete their
 * own. Reads and writes go to the existing comments table, so counts and
 * threads persist across devices and are shared by all readers.
 * ------------------------------------------------------------------ */

type CommentThreadProps = {
  postId: string;
  userId: string | null;
  /** Optional copy shown when the reader is not signed in. */
  signInHint?: string;
};

export function countComments(nodes: PostComment[]): number {
  return nodes.reduce((total, node) => total + 1 + countComments(node.replies), 0);
}

export function CommentThread({ postId, userId, signInHint }: CommentThreadProps) {
  const client = useQueryClient();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["post-comments", postId, userId],
    queryFn: () => fetchComments(postId, userId),
  });

  const comments = query.data ?? [];
  const total = countComments(comments);

  async function refresh() {
    await client.invalidateQueries({ queryKey: ["post-comments", postId] });
    await client.invalidateQueries({ queryKey: ["community-feed"] });
  }

  async function post(event: React.FormEvent) {
    event.preventDefault();
    if (!userId) {
      setError("Please sign in to join the conversation.");
      return;
    }
    const content = draft.trim();
    if (content.length < 1) {
      setError("Write something before posting your comment.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await addComment({ postId, userId, content });
      setDraft("");
      await refresh();
    } catch (caught) {
      setError(errMsg(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label="Comments"
      className="mt-3 rounded-md border border-border bg-secondary/20 p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-widest">
          Comments <span className="text-muted-foreground">({total})</span>
        </h3>
        <Link
          to="/community/$postId"
          params={{ postId }}
          className="text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground"
        >
          Open post
        </Link>
      </div>

      {userId ? (
        <form onSubmit={post} className="mt-3">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={2}
            maxLength={2000}
            placeholder="Add a comment…"
            aria-label="Write a comment"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
              {draft.length}/2000
            </span>
            <button
              type="submit"
              disabled={busy}
              className="rounded-md bg-primary px-3 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground disabled:opacity-60"
            >
              {busy ? "Posting…" : "Post comment"}
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          {signInHint ?? "Sign in to post a comment."}{" "}
          <Link to="/auth" className="font-semibold text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      )}

      {error ? (
        <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">
          {error}
        </p>
      ) : null}

      {query.isLoading ? (
        <p className="mt-3 text-xs text-muted-foreground">Loading comments…</p>
      ) : query.error ? (
        <p className="mt-3 text-xs text-destructive">{errMsg(query.error)}</p>
      ) : comments.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">
          No comments yet — be the first to reply.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {comments.map((comment) => (
            <CommentNode
              key={comment.id}
              comment={comment}
              postId={postId}
              userId={userId}
              depth={0}
              onChanged={refresh}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

type CommentNodeProps = {
  comment: PostComment;
  postId: string;
  userId: string | null;
  depth: number;
  onChanged: () => Promise<void>;
};

function CommentNode({ comment, postId, userId, depth, onChanged }: CommentNodeProps) {
  const [replying, setReplying] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(comment.content);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      await onChanged();
      return true;
    } catch (caught) {
      setError(errMsg(caught));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function sendReply(event: React.FormEvent) {
    event.preventDefault();
    if (!userId) {
      setError("Please sign in to reply.");
      return;
    }
    const content = replyDraft.trim();
    if (!content) {
      setError("Write a reply before sending it.");
      return;
    }
    const ok = await run(() => addComment({ postId, userId, content, parentId: comment.id }));
    if (ok) {
      setReplyDraft("");
      setReplying(false);
    }
  }

  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!userId) return;
    const content = editDraft.trim();
    if (!content) {
      setError("A comment cannot be empty.");
      return;
    }
    const ok = await run(() =>
      editComment({
        commentId: comment.id,
        postId,
        userId,
        parentId: comment.parentId,
        content,
        hasReplies: comment.replies.length > 0,
      }),
    );
    if (ok) setEditing(false);
  }

  async function remove() {
    if (!window.confirm("Delete this comment? Replies to it stay in the thread.")) return;
    await run(() => deleteComment(comment.id));
  }

  return (
    <li className="min-w-0">
      <div className="rounded-md border border-border bg-background p-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-xs font-semibold">{comment.authorName}</span>
          {comment.authorHandle ? (
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
              {comment.authorHandle}
            </span>
          ) : null}
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
            {dateTime(comment.createdAt)}
          </span>
        </div>

        {editing ? (
          <form onSubmit={saveEdit} className="mt-2">
            <textarea
              value={editDraft}
              onChange={(event) => setEditDraft(event.target.value)}
              rows={2}
              maxLength={2000}
              aria-label="Edit comment"
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-primary px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-primary-foreground disabled:opacity-60"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setEditDraft(comment.content);
                  setError(null);
                }}
                className="rounded-md border border-border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <p className="mt-1 whitespace-pre-line break-words text-sm">{comment.content}</p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-widest text-muted-foreground">
          <button
            type="button"
            onClick={() => {
              setReplying((open) => !open);
              setError(null);
            }}
            aria-expanded={replying}
            className="hover:text-foreground"
          >
            {replying ? "Cancel reply" : "Reply"}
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
          {comment.replies.length > 0 ? (
            <span>
              {comment.replies.length} {comment.replies.length === 1 ? "reply" : "replies"}
            </span>
          ) : null}
        </div>

        {error ? (
          <p className="mt-2 rounded-md border border-destructive/40 bg-destructive/10 p-2 text-[11px] text-destructive">
            {error}
          </p>
        ) : null}

        {replying ? (
          <form onSubmit={sendReply} className="mt-2">
            <textarea
              value={replyDraft}
              onChange={(event) => setReplyDraft(event.target.value)}
              rows={2}
              maxLength={2000}
              placeholder={`Reply to ${comment.authorName}…`}
              aria-label={`Reply to ${comment.authorName}`}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={busy}
              className="mt-2 rounded-md bg-primary px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-primary-foreground disabled:opacity-60"
            >
              {busy ? "Sending…" : "Post reply"}
            </button>
          </form>
        ) : null}
      </div>

      {comment.replies.length > 0 ? (
        <ul
          className={
            depth < 3
              ? "mt-2 space-y-2 border-l border-border pl-3 sm:pl-4"
              : "mt-2 space-y-2"
          }
        >
          {comment.replies.map((reply) => (
            <CommentNode
              key={reply.id}
              comment={reply}
              postId={postId}
              userId={userId}
              depth={depth + 1}
              onChanged={onChanged}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
