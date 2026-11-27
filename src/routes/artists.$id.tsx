import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { sb } from "@/lib/db";
import { q, type Row } from "@/lib/queries";
import { artistDirectoryQuery, profileOf } from "@/lib/artist-profile";
import { Artwork, Container, Empty, Loading } from "@/components/site/ui";
import { ReleaseCard } from "@/components/site/cards";
import { dateOnly } from "@/lib/format";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/artists/$id")({
  head: () => meta("Member profile", "Official ZONÉ member profile."),
  component: Profile,
});

function Profile() {
  const { id } = Route.useParams();
  const directory = useQuery(artistDirectoryQuery);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["artist", id],
    queryFn: async () => {
      const a = await q<Row | null>(sb.from("artists").select("*").eq("id", Number(id) || 0).maybeSingle());
      const rel = a ? await q(sb.from("releases").select("*").eq("artist_id", a["id"]).eq("status", "Published")) : [];
      return a ? { a, rel } : null;
    },
  });

  if (isLoading) return <Loading />;
  if (isError) {
    return (
      <Container>
        <Empty title="Profile could not be loaded" body="Please refresh the page to try again." action={<Link to="/artists" className="underline">All artists</Link>} />
      </Container>
    );
  }
  if (!data) {
    return (
      <Container>
        <Empty title="Profile not found" action={<Link to="/artists" className="underline">All artists</Link>} />
      </Container>
    );
  }

  const { a, rel } = data;
  const prof = profileOf(directory.data ?? {}, a["id"]);
  const socials = Object.entries((a["socials"] ?? {}) as Record<string, string>).filter(([, v]) => v);
  const gallery = (a["gallery"] ?? []) as string[];
  const members = prof.members.filter((member) => member.name);
  const facts: { label: string; value: string }[] = [
    prof.agency ? { label: "Agency", value: prof.agency } : null,
    prof.nationality ? { label: "Nationality", value: prof.nationality } : null,
    a["debut_date"] ? { label: "Debut", value: dateOnly(a["debut_date"]) } : null,
    a["birthday"] ? { label: "Birthday", value: String(a["birthday"]) } : null,
  ].filter((fact): fact is { label: string; value: string } => fact !== null);

  return (
    <Container>
      <div className="grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="aspect-[3/4] overflow-hidden rounded-lg border border-border"><Artwork src={a["profile_image"]} alt={a["name"]} /></div>
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
            {[prof.artist_type, a["position"]].filter(Boolean).join(" · ") || "Artist"}
          </p>
          <h1 className="mt-2 text-4xl font-black uppercase text-chrome md:text-6xl">{a["stage_name"] || a["name"]}</h1>
          {a["stage_name"] && <p className="mt-1 text-muted-foreground">{a["name"]}</p>}
          {facts.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="text-[11px] uppercase tracking-widest text-muted-foreground">{fact.label}</dt>
                  <dd className="mt-0.5">{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {a["description"] && <p className="mt-6 whitespace-pre-line text-muted-foreground">{a["description"]}</p>}
          {socials.length > 0 && <div className="mt-6 flex flex-wrap gap-2">{socials.map(([k, v]) => <a key={k} href={v} target="_blank" rel="noreferrer" className="rounded-full border border-border px-4 py-1.5 text-xs uppercase tracking-widest hover:bg-accent">{k}</a>)}</div>}
        </div>
      </div>
      {members.length > 0 && (
        <>
          <h2 className="mb-4 mt-12 text-xl font-bold uppercase">Members</h2>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {members.map((member) => (
              <div key={member.id} className="rounded-lg border border-border p-3">
                <div className="aspect-square overflow-hidden rounded-md border border-border">
                  <Artwork src={member.profile_image} alt={member.name} />
                </div>
                <p className="mt-3 font-display font-bold uppercase">{member.name}</p>
                {member.position && <p className="text-xs text-muted-foreground">{member.position}</p>}
                {member.bio && <p className="mt-2 text-xs text-muted-foreground">{member.bio}</p>}
              </div>
            ))}
          </div>
        </>
      )}
      {gallery.length > 0 && <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">{gallery.map((g) => <img key={g} src={g} alt="" loading="lazy" className="aspect-square rounded-lg object-cover" />)}</div>}
      {rel.length > 0 && <><h2 className="mb-4 mt-12 text-xl font-bold uppercase">Discography</h2><div className="grid grid-cols-2 gap-6 md:grid-cols-4">{rel.map((r) => <ReleaseCard key={r["id"]} r={r} />)}</div></>}
    </Container>
  );
}
