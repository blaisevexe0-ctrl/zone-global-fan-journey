import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Heart, MessageCircle, Share2, BadgeCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUser } from "@/lib/auth";
import {
  OFFICIAL_MEMBERS,
  addComment,
  artistUpdatesQuery,
  filterArtistUpdates,
  loadComments,
  toggleLike,
  type ArtistFilter,
  type ArtistUpdate,
} from "@/lib/artist-updates";

const FILTERS: ArtistFilter[] = ["ALL", ...OFFICIAL_MEMBERS];

function when(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

async function shareUpdate(update: ArtistUpdate) {
  const url = `${window.location.origin}/artists/${update.artistId}`;
  try {
    if (navigator.share) await navigator.share({ title: `${update.artistName} on ZONÉ BOY`, url });
    else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied.");
    }
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Could not share this update.");
  }
}

function CommentBox({ postId, onPosted }: { postId: string; onPosted: () => void }) {
  const user = useUser().data;
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: comments = [], refetch } = useQuery({
    queryKey: ["artist-update-comments", postId],
    queryFn: () => loadComments(postId),
  });

  if (!user) {
    return (
      <p className="px-5 pb-4 text-xs text-muted-foreground">
        <Link to="/auth" className="underline">
          Sign in
        </Link>{" "}
        to comment.
      </p>
    );
  }

  return (
    <div className="space-y-3 border-t border-border px-5 py-4">
      {comments.map((comment) => (
        <p key={String(comment["id"])} className="text-sm">
          <span className="text-xs text-muted-foreground">
            {String(comment["user_id"] ?? "") === user.id ? "You" : "ZONÉ Fan"} · {when(String(comment["created_at"] ?? ""))}
          </span>
          <br />
          {String(comment["content"] ?? "")}
        </p>
      ))}
      <form
        className="flex items-center gap-2"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!text.trim() || busy) return;
          setBusy(true);
          try {
            await addComment(postId, user.id, text);
            setText("");
            await refetch();
            onPosted();
          } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not post the comment.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <Input aria-label="Comment" placeholder="Add a comment" value={text} maxLength={1000} onChange={(event) => setText(event.target.value)} />
        <Button type="submit" size="sm" disabled={busy || !text.trim()}>
          Post
        </Button>
      </form>
    </div>
  );
}

export function UpdateCard({ update, onChanged }: { update: ArtistUpdate; onChanged: () => void }) {
  const user = useUser().data;
  const [showComments, setShowComments] = useState(false);
  const [liking, setLiking] = useState(false);
  const [likes, setLikes] = useState(update.likes);
  const [comments, setComments] = useState(update.comments);

  return (
    <article className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
      <header className="flex items-center gap-3 px-5 py-4">
        {update.avatar ? (
          <img src={update.avatar} alt="" className="h-10 w-10 rounded-full object-cover" loading="lazy" />
        ) : (
          <span className="grid h-10 w-10 place-items-center rounded-full border border-border text-sm font-semibold">
            {update.member.slice(0, 1)}
          </span>
        )}
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-semibold">
            <Link to="/artists/$id" params={{ id: String(update.artistId) }} className="truncate hover:underline">
              {update.artistName}
            </Link>
            <BadgeCheck aria-label="Verified official artist" className="h-4 w-4 shrink-0 text-foreground" />
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{when(update.createdAt)}</p>
        </div>
      </header>

      {update.caption && <p className="whitespace-pre-line break-words px-5 pb-4 text-sm leading-relaxed">{update.caption}</p>}

      {update.media.map((item) =>
        item.type === "video" ? (
          <video key={item.url} src={item.url} controls playsInline className="max-h-[520px] w-full bg-black object-contain" />
        ) : (
          <img key={item.url} src={item.url} alt="" loading="lazy" className="max-h-[520px] w-full object-contain" />
        ),
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
        {user ? (
          <Button
            variant="ghost"
            size="sm"
            aria-label="Like update"
            disabled={liking}
            onClick={async () => {
              setLiking(true);
              try {
                const liked = await toggleLike(update.id, user.id);
                setLikes((value) => Math.max(0, value + (liked ? 1 : -1)));
                onChanged();
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Could not update the like.");
              } finally {
                setLiking(false);
              }
            }}
          >
            <Heart />
            {likes}
          </Button>
        ) : (
          <Button asChild variant="ghost" size="sm">
            <Link to="/auth">
              <Heart />
              {likes}
            </Link>
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => setShowComments((value) => !value)} aria-expanded={showComments}>
          <MessageCircle />
          {comments}
          <span className="sr-only">Comments</span>
        </Button>
        <Button variant="ghost" size="icon" title="Share update" aria-label="Share update" onClick={() => shareUpdate(update)}>
          <Share2 />
        </Button>
      </div>

      {showComments && (
        <CommentBox
          postId={update.id}
          onPosted={() => {
            setComments((value) => value + 1);
            onChanged();
          }}
        />
      )}
    </article>
  );
}

/**
 * Homepage LATEST ARTIST UPDATES — published posts from SEOHA, JUN, RYU and RAON only.
 * Reads the database directly; fan and community posts can never appear here.
 */
export function ArtistUpdatesSection() {
  const [filter, setFilter] = useState<ArtistFilter>("ALL");
  const queryClient = useQueryClient();
  const { data: updates = [], isLoading, error } = useQuery({
    ...artistUpdatesQuery,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });

  const visible = useMemo(() => filterArtistUpdates(updates, filter), [updates, filter]);
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["artist-updates"] });
  };

  return (
    <section id="latest-artist-updates" aria-labelledby="latest-artist-updates-title" className="border-t border-border py-16">
      <div className="mx-auto w-full max-w-6xl px-5">
        <p className="text-xs font-semibold uppercase tracking-[0.32em] text-muted-foreground">Official</p>
        <h2 id="latest-artist-updates-title" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Latest Artist Updates
        </h2>

        <div role="tablist" aria-label="Filter artist updates" className="mt-6 flex flex-wrap gap-2">
          {FILTERS.map((member) => (
            <button
              key={member}
              role="tab"
              type="button"
              aria-selected={filter === member}
              onClick={() => setFilter(member)}
              className={`rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] transition ${
                filter === member ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {member}
            </button>
          ))}
        </div>

        {isLoading ? (
          <p className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading artist updates…
          </p>
        ) : error ? (
          <p className="mt-8 text-sm text-muted-foreground">Artist updates are unavailable right now.</p>
        ) : visible.length === 0 ? (
          <p className="mt-8 text-sm text-muted-foreground">
            No {filter === "ALL" ? "" : `${filter} `}artist updates yet. Published posts from the official accounts appear here automatically.
          </p>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {visible.map((update) => (
              <UpdateCard key={update.id} update={update} onChanged={refresh} />
            ))}
          </div>
        )}

        <div className="mt-8">
          <Button asChild variant="link" size="sm" className="px-0">
            <Link to="/artists">View all artists</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
