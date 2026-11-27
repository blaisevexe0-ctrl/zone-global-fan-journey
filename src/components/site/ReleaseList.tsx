import { useQuery } from "@tanstack/react-query";
import { releasesQuery } from "@/lib/queries";
import { Container, Empty, Loading, PageHeader } from "./ui";
import { ReleaseCard } from "./cards";

export function ReleaseList({ title, subtitle, types, videosOnly }: { title: string; subtitle: string; types?: string[]; videosOnly?: boolean }) {
  const { data, isLoading } = useQuery(releasesQuery);
  const rows = (data ?? []).filter((r) => (!types || types.includes(r["release_type"])) && (!videosOnly || r["mv_url"]));
  return (
    <>
      <PageHeader eyebrow="Music" title={title} subtitle={subtitle} />
      <Container>
        {isLoading ? <Loading /> : rows.length === 0 ? (
          <Empty title="Nothing published yet" body="Official releases will appear here once CM ENTERTAINMENT publishes them." />
        ) : videosOnly ? (
          <div className="grid gap-6 md:grid-cols-2">
            {rows.map((r) => (
              <div key={r["id"]} className="overflow-hidden rounded-lg border border-border bg-card">
                <div className="aspect-video"><iframe src={embed(r["mv_url"])} title={r["title"]} className="h-full w-full" loading="lazy" allowFullScreen /></div>
                <p className="p-4 font-display text-sm font-bold uppercase">{r["title"]}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">{rows.map((r) => <ReleaseCard key={r["id"]} r={r} />)}</div>
        )}
      </Container>
    </>
  );
}

export function embed(url: string): string {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : url;
}
