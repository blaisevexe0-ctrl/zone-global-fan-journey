import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useUser } from "@/lib/auth";
import { PageHeader, Container, Empty, Loading, SectionTitle, Badge } from "@/components/site/ui";
import { sb, errMsg } from "@/lib/db";
import { q, type Row } from "@/lib/queries";
import { dateTime } from "@/lib/format";
import { meta } from "@/lib/seo";
import {
  castVote,
  followedArtists,
  followCount,
  loadFanStore,
  myLetters,
  pollIsOpen,
  pollResults,
  submitLetter,
  toggleFollow,
  totalRealVotes,
  totalSimulatedVotes,
  type FanLetter,
  type Poll,
} from "@/lib/fan-zone";

export const Route = createFileRoute("/fan-zone")({
  head: () =>
    meta("Fan Zone", "Vote in official fan polls, send letters to the artists and follow your favourites."),
  component: FanZonePage,
});

type ArtistRow = { id: string; name: string; image: string | null };

function artistName(row: Row): string {
  return String(row["stage_name"] ?? row["name"] ?? "ZONÉ");
}

function FanZonePage() {
  // Auth state resolves differently during SSR and hydration, so hold the first
  // paint until mount to keep server HTML and the hydration pass identical.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const user = useUser();
  const userId = user.data?.id ?? null;
  const qc = useQueryClient();

  const store = useQuery({ queryKey: ["fan-zone"], queryFn: loadFanStore });
  const artists = useQuery({
    queryKey: ["fan-zone-artists"],
    queryFn: async () => {
      const rows = await q<Row[]>(sb.from("artists").select("*").order("name"));
      const published = rows.filter((row) => String(row["Status"] ?? row["status"] ?? "").toLowerCase() === "published");
      const source = published.length ? published : rows;
      return source.map<ArtistRow>((row) => ({
        id: String(row["id"]),
        name: artistName(row),
        image: (row["profile_image"] ?? null) as string | null,
      }));
    },
  });

  const letters = useQuery({
    queryKey: ["fan-zone-my-letters", userId],
    enabled: !!userId,
    queryFn: () => myLetters(userId as string),
  });

  const vote = useMutation({
    mutationFn: ({ pollId, optionId }: { pollId: string; optionId: string }) =>
      castVote(pollId, userId as string, optionId),
    onSuccess: () => {
      toast.success("Your vote is saved.");
      qc.invalidateQueries({ queryKey: ["fan-zone"] });
    },
    onError: (error) => toast.error(errMsg(error)),
  });

  const follow = useMutation({
    mutationFn: (artistId: string) => toggleFollow(userId as string, artistId),
    onSuccess: (result) => {
      toast.success(result.following ? "You now follow this artist." : "You unfollowed this artist.");
      qc.invalidateQueries({ queryKey: ["fan-zone"] });
    },
    onError: (error) => toast.error(errMsg(error)),
  });

  const data = store.data;
  const following = useMemo(
    () => (data && userId ? followedArtists(data, userId) : []),
    [data, userId],
  );

  return (
    <>
      <PageHeader
        eyebrow="Community"
        title="Fan Zone"
        subtitle="Official polls, letters to the artists and the artists you follow — all saved to your account."
      />
      <Container>
        {!mounted || store.isLoading ? (
          <Loading label="Loading the fan zone" />
        ) : store.error ? (
          <Empty title="The fan zone could not be loaded" body={errMsg(store.error)} />
        ) : (
          <div className="grid gap-10">
            <section>
              <SectionTitle title="Fan polls" eyebrow="Vote" />
              {!userId ? (
                <p className="mb-4 text-sm text-muted-foreground">
                  <Link to="/auth" className="underline">
                    Sign in
                  </Link>{" "}
                  to vote. Results are visible to everyone.
                </p>
              ) : null}
              {(data?.polls ?? []).length === 0 ? (
                <Empty title="No polls yet" body="The team has not opened a fan poll. Check back after the next release." />
              ) : (
                <div className="grid gap-4">
                  {(data?.polls ?? []).map((poll) => (
                    <PollCard
                      key={poll.id}
                      poll={poll}
                      votes={data?.votes[poll.id] ?? {}}
                      myChoice={userId ? data?.votes[poll.id]?.[userId] ?? null : null}
                      signedIn={!!userId}
                      busy={vote.isPending}
                      onVote={(optionId) => vote.mutate({ pollId: poll.id, optionId })}
                    />
                  ))}
                </div>
              )}
            </section>

            <section>
              <SectionTitle title="Letters to the artists" eyebrow="Fan letters" />
              <LetterForm
                artists={artists.data ?? []}
                signedIn={!!userId}
                onSubmitted={() => qc.invalidateQueries({ queryKey: ["fan-zone-my-letters"] })}
              />
              {userId ? (
                <div className="mt-6">
                  <h3 className="font-display text-xs font-bold uppercase tracking-widest text-muted-foreground">
                    My letters
                  </h3>
                  {letters.isLoading ? (
                    <Loading label="Loading your letters" />
                  ) : (letters.data ?? []).length === 0 ? (
                    <p className="mt-2 text-sm text-muted-foreground">You have not sent a letter yet.</p>
                  ) : (
                    <div className="mt-3 grid gap-3">
                      {(letters.data ?? []).map((letter) => (
                        <div key={letter.id} className="rounded-lg border border-border bg-card/40 p-4">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-display text-sm font-semibold">To {letter.artistName}</span>
                            <Badge>{letter.status.toUpperCase()}</Badge>
                            <span className="text-xs text-muted-foreground">{dateTime(letter.createdAt)}</span>
                          </div>
                          <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{letter.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </section>

            <section>
              <SectionTitle title="Artists you follow" eyebrow="Follow" />
              {!userId ? (
                <p className="mb-4 text-sm text-muted-foreground">
                  <Link to="/auth" className="underline">
                    Sign in
                  </Link>{" "}
                  to follow artists and see their updates first.
                </p>
              ) : null}
              {artists.isLoading ? (
                <Loading label="Loading artists" />
              ) : (artists.data ?? []).length === 0 ? (
                <Empty title="No artists published yet" body="Artists appear here as soon as the team publishes them." />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {(artists.data ?? []).map((artist) => {
                    const isFollowing = following.includes(artist.id);
                    return (
                      <div
                        key={artist.id}
                        className="flex items-center gap-3 rounded-lg border border-border bg-card/40 p-4"
                      >
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-muted">
                          {artist.image ? (
                            <img src={artist.image} alt={artist.name} className="h-full w-full object-cover" />
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-sm font-semibold">{artist.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {data ? followCount(data, artist.id) : 0} following
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!userId || follow.isPending}
                          onClick={() => follow.mutate(artist.id)}
                          className={`shrink-0 rounded-md border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest transition disabled:opacity-50 ${
                            isFollowing
                              ? "border-primary bg-primary/15 text-primary"
                              : "border-border text-foreground hover:border-primary/60"
                          }`}
                        >
                          {isFollowing ? "Following" : "Follow"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </Container>
    </>
  );
}

function PollCard({
  poll,
  votes,
  myChoice,
  signedIn,
  busy,
  onVote,
}: {
  poll: Poll;
  votes: Record<string, string>;
  myChoice: string | null;
  signedIn: boolean;
  busy: boolean;
  onVote: (optionId: string) => void;
}) {
  const open = pollIsOpen(poll);
  const results = pollResults(poll, votes);
  const showResults = !open || !!myChoice;

  return (
    <div className="rounded-lg border border-border bg-card/40 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold">{poll.question}</h3>
          {poll.description ? (
            <p className="mt-1 text-sm text-muted-foreground">{poll.description}</p>
          ) : null}
        </div>
        <Badge>{open ? "OPEN" : "CLOSED"}</Badge>
      </div>

      {poll.closesAt ? (
        <p className="mt-2 text-xs text-muted-foreground">
          {open ? "Closes" : "Closed"} {dateTime(poll.closesAt)}
        </p>
      ) : null}

      <div className="mt-4 grid gap-2">
        {results.map((option) => {
          const chosen = myChoice === option.id;
          return (
            <button
              key={option.id}
              type="button"
              disabled={!open || !signedIn || !!myChoice || busy}
              onClick={() => onVote(option.id)}
              className={`relative overflow-hidden rounded-md border px-3 py-2 text-left text-sm transition disabled:cursor-default ${
                chosen ? "border-primary text-primary" : "border-border hover:border-primary/60"
              }`}
            >
              {showResults ? (
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 bg-primary/10"
                  style={{ width: `${option.percent}%` }}
                />
              ) : null}
              <span className="relative flex items-center justify-between gap-3">
                <span className="font-medium">
                  {option.label}
                  {chosen ? " · your vote" : ""}
                </span>
                {showResults ? (
                  <span className="text-xs text-muted-foreground">
                    {option.real} fan · {option.npc} simulated · {option.percent}%
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] uppercase tracking-widest text-muted-foreground">
        {totalRealVotes(poll, votes)} fan votes · {totalSimulatedVotes(poll)} simulated
      </p>
    </div>
  );
}

function LetterForm({
  artists,
  signedIn,
  onSubmitted,
}: {
  artists: ArtistRow[];
  signedIn: boolean;
  onSubmitted: () => void;
}) {
  const [artistId, setArtistId] = useState("");
  const [body, setBody] = useState("");

  const send = useMutation({
    mutationFn: async () => {
      const user = (await sb.auth.getUser()).data.user;
      if (!user) throw new Error("Sign in to send a letter.");
      const artist = artists.find((item) => item.id === artistId);
      return submitLetter({
        artistId,
        artistName: artist?.name ?? "ZONÉ",
        userId: user.id,
        authorName: String(user.user_metadata?.["full_name"] ?? user.email ?? "Fan"),
        body,
      });
    },
    onSuccess: () => {
      setBody("");
      toast.success("Letter sent. It appears here once the team reviews it.");
      onSubmitted();
    },
    onError: (error) => toast.error(errMsg(error)),
  });

  if (!signedIn) {
    return (
      <p className="text-sm text-muted-foreground">
        <Link to="/auth" className="underline">
          Sign in
        </Link>{" "}
        to write a letter to your favourite artist.
      </p>
    );
  }

  return (
    <form
      className="grid gap-3 rounded-lg border border-border bg-card/40 p-5"
      onSubmit={(event) => {
        event.preventDefault();
        send.mutate();
      }}
    >
      <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground" htmlFor="letter-artist">
        Artist
      </label>
      <select
        id="letter-artist"
        value={artistId}
        onChange={(event) => setArtistId(event.target.value)}
        required
        className="rounded-md border border-border bg-background px-3 py-2 text-sm"
      >
        <option value="">Choose an artist</option>
        {artists.map((artist) => (
          <option key={artist.id} value={artist.id}>
            {artist.name}
          </option>
        ))}
      </select>

      <label className="text-xs font-semibold uppercase tracking-widest text-muted-foreground" htmlFor="letter-body">
        Your letter
      </label>
      <textarea
        id="letter-body"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={5}
        required
        minLength={10}
        maxLength={4000}
        placeholder="Write something encouraging to ZONÉ…"
        className="rounded-md border border-border bg-background px-3 py-2 text-sm"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">{body.trim().length}/4000</span>
        <button
          type="submit"
          disabled={send.isPending || !artistId || body.trim().length < 10}
          className="rounded-md bg-primary px-4 py-2 text-xs font-bold uppercase tracking-widest text-primary-foreground disabled:opacity-50"
        >
          {send.isPending ? "Sending…" : "Send letter"}
        </button>
      </div>
    </form>
  );
}
