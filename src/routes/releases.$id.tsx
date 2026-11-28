import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { sb } from "@/lib/db";
import { q, type Row } from "@/lib/queries";
import { Artwork, Container, Empty, Loading } from "@/components/site/ui";
import { embed } from "@/components/site/ReleaseList";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/releases/$id")({
  head: () => meta("Release", "Official ZONÉ release."),
  component: Release,
});

type Track = string | { title: string; duration?: string };

/** Tracklists arrive either as a JSON array or as JSON/plain text, so normalize both shapes. */
function normalizeTracks(value: unknown): Track[] {
  if (Array.isArray(value)) return value as Track[];
  if (typeof value === "string" && value.trim()) {
    const text = value.trim();
    if (text.startsWith("[")) {
      try {
        const parsed: unknown = JSON.parse(text);
        if (Array.isArray(parsed)) return parsed as Track[];
      } catch {
        // fall back to splitting lines
      }
    }
    return text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [];
}

/** Streaming links arrive as a JSON object or as a JSON string; never throw on malformed data. */
function normalizeLinks(value: unknown): Record<string, string> {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, string>;
  if (typeof value === "string" && value.trim().startsWith("{")) {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, string>;
    } catch {
      // ignore malformed JSON
    }
  }
  return {};
}

function Release() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["release", id],
    queryFn: () => q<Row | null>(sb.from("releases").select("*").eq("id", id).maybeSingle()),
    // The music list already holds full rows, so open the release instantly instead of a spinner.
    placeholderData: () =>
      queryClient.getQueryData<Row[]>(["releases"])?.find((row) => String(row["id"]) === String(id)),
  });
  if (isLoading) return <Loading />;
  if (!data) return <Container><Empty title="Release not found" action={<Link to="/music" className="underline">Back to music</Link>} /></Container>;
  const tracks = normalizeTracks(data["tracklist"]);
  const links = Object.entries(normalizeLinks(data["streaming_links"])).filter(([, v]) => v);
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
