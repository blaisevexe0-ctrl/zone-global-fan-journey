import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { sb } from "@/lib/db";
import { q, type Row } from "@/lib/queries";
import { Artwork, Container, Empty, Loading } from "@/components/site/ui";
import { ReleaseCard } from "@/components/site/cards";
import { UpdateCard } from "@/components/artist-updates/ArtistUpdatesSection";
import { artistUpdatesForQuery } from "@/lib/artist-updates";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/artists/$id")({
  head: () => meta("Member profile", "Official ZONÉ member profile."),
  component: Profile,
});

function Profile() {
  const { id } = Route.useParams();
  const artistId = Number(id) || 0;
  const queryClient = useQueryClient();
  // This artist's published official updates, shown on their own profile page.
  const updates = useQuery(artistUpdatesForQuery(artistId));
  const { data, isLoading } = useQuery({
    queryKey: ["artist", id],
    queryFn: async () => {
      const a = await q<Row | null>(sb.from("artists").select("*").eq("id", Number(id) || 0).maybeSingle());
      const rel = a ? await q(sb.from("releases").select("*").eq("artist_id", a["id"]).eq("status", "Published")) : [];
      return a ? { a, rel } : null;
    },
  });
  if (isLoading) return <Loading />;
  if (!data) return <Container><Empty title="Profile not found" action={<Link to="/artists" className="underline">All artists</Link>} /></Container>;
  const { a, rel } = data;
  const socials = Object.entries((a["socials"] ?? {}) as Record<string, string>).filter(([, v]) => v);
  const gallery = (a["gallery"] ?? []) as string[];
  return (
    <Container>
      <div className="grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="aspect-[3/4] overflow-hidden rounded-lg border border-border"><Artwork src={a["profile_image"]} alt={a["name"]} /></div>
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">{a["position"] ?? "Member"}</p>
          <h1 className="mt-2 text-4xl font-black uppercase text-chrome md:text-6xl">{a["stage_name"] || a["name"]}</h1>
          {a["stage_name"] && <p className="mt-1 text-muted-foreground">{a["name"]}</p>}
          {a["birthday"] && <p className="mt-4 text-sm">Birthday: {a["birthday"]}</p>}
          {a["description"] && <p className="mt-6 whitespace-pre-line text-muted-foreground">{a["description"]}</p>}
          {socials.length > 0 && <div className="mt-6 flex flex-wrap gap-2">{socials.map(([k, v]) => <a key={k} href={v} target="_blank" rel="noreferrer" className="rounded-full border border-border px-4 py-1.5 text-xs uppercase tracking-widest hover:bg-accent">{k}</a>)}</div>}
        </div>
      </div>
      {gallery.length > 0 && <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">{gallery.map((g) => <img key={g} src={g} alt="" loading="lazy" className="aspect-square rounded-lg object-cover" />)}</div>}
      {rel.length > 0 && <><h2 className="mb-4 mt-12 text-xl font-bold uppercase">Discography</h2><div className="grid grid-cols-2 gap-6 md:grid-cols-4">{rel.map((r) => <ReleaseCard key={r["id"]} r={r} />)}</div></>}
      <section id="artist-updates" aria-labelledby="artist-updates-title" className="mt-12 border-t border-border pt-10">
        <h2 id="artist-updates-title" className="mb-4 font-display text-xl font-bold">Artist Updates</h2>
        {updates.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading updates…</p>
        ) : updates.error ? (
          <p className="text-sm text-muted-foreground">Updates are unavailable right now.</p>
        ) : (updates.data?.length ?? 0) > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {updates.data?.map((update) => (
              <UpdateCard
                key={update.id}
                update={update}
                onChanged={() => {
                  void queryClient.invalidateQueries({ queryKey: ["artist-updates"] });
                }}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No updates from {a["stage_name"] || a["name"]} yet. Published posts appear here automatically.
          </p>
        )}
      </section>
    </Container>
  );
}
