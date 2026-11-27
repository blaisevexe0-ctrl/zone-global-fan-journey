import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { sb } from "@/lib/db";
import { q, type Row } from "@/lib/queries";
import { Artwork, Container, Empty, Loading } from "@/components/site/ui";
import { embed } from "@/components/site/ReleaseList";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/releases/$id")({
  head: () => meta("Release", "Official ZONÉ release."),
  component: Release,
});

function Release() {
  const { id } = Route.useParams();
  const { data, isLoading } = useQuery({ queryKey: ["release", id], queryFn: () => q<Row | null>(sb.from("releases").select("*").eq("id", id).maybeSingle()) });
  if (isLoading) return <Loading />;
  if (!data) return <Container><Empty title="Release not found" action={<Link to="/music" className="underline">Back to music</Link>} /></Container>;
  const tracks = (data["tracklist"] ?? []) as (string | { title: string; duration?: string })[];
  const links = Object.entries((data["streaming_links"] ?? {}) as Record<string, string>).filter(([, v]) => v);
  return (
    <Container className="grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="aspect-square overflow-hidden rounded-lg border border-border"><Artwork src={data["cover_url"]} alt={`${data["title"]} cover`} label={data["title"]} /></div>
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">{data["release_type"]} · {data["release_date"] ?? "TBA"}</p>
        <h1 className="mt-2 text-3xl font-black uppercase text-chrome md:text-5xl">{data["title"]}</h1>
        {data["description"] && <p className="mt-4 text-muted-foreground">{data["description"]}</p>}
        {links.length > 0 && <div className="mt-6 flex flex-wrap gap-2">{links.map(([k, v]) => <a key={k} href={v} target="_blank" rel="noreferrer" className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold uppercase tracking-widest hover:bg-accent">{k}</a>)}</div>}
        {tracks.length > 0 && (
          <ol className="mt-8 divide-y divide-border rounded-lg border border-border">
            {tracks.map((t, i) => { const title = typeof t === "string" ? t : t.title; return <li key={i} className="flex gap-4 px-4 py-3 text-sm"><span className="w-6 text-muted-foreground">{i + 1}</span>{title}</li>; })}
          </ol>
        )}
        {data["credits"] && <p className="mt-6 whitespace-pre-line text-sm text-muted-foreground">{data["credits"]}</p>}
        {data["mv_url"] && <div className="mt-8 aspect-video overflow-hidden rounded-lg border border-border"><iframe src={embed(data["mv_url"])} title={`${data["title"]} music video`} className="h-full w-full" allowFullScreen /></div>}
      </div>
    </Container>
  );
}
