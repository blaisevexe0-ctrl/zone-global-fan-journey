import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { sb } from "@/lib/db";
import { q, type Row } from "@/lib/queries";
import { Container, Empty, Loading } from "@/components/site/ui";
import { dateOnly } from "@/lib/format";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/announcements/$id")({
  head: () => meta("Announcement", "Official announcement from CM ENTERTAINMENT."),
  component: Ann,
});

function Ann() {
  const { id } = Route.useParams();
  const numericId = Number(id) || 0;
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["ann", id],
    queryFn: () =>
      q<Row | null>(
        sb.from("Announcement").select("*").eq("id", numericId).eq("Status", "Published").maybeSingle(),
      ),
    // The list already holds full rows, so render the article instantly instead of a spinner.
    placeholderData: () =>
      queryClient.getQueryData<Row[]>(["announcements"])?.find((row) => Number(row["id"]) === numericId),
  });
  if (isLoading) return <Loading />;
  if (isError)
    return (
      <Container>
        <Empty
          title="Could not load this announcement"
          body="The connection was interrupted. Please try again."
          action={
            <button type="button" onClick={() => void refetch()} className="underline">
              Retry
            </button>
          }
        />
      </Container>
    );
  if (!data) return <Container><Empty title="Announcement not found" action={<Link to="/announcements" className="underline">All announcements</Link>} /></Container>;
  return (
    <Container className="max-w-3xl">
      <Link to="/announcements" className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground">← Announcements</Link>
      <p className="mt-6 text-[11px] uppercase tracking-widest text-muted-foreground">{data["category"] ?? "Notice"} · {dateOnly(data["published_at"] ?? data["created_at"])}</p>
      <h1 className="mt-2 text-3xl font-black uppercase text-chrome md:text-5xl">{data["title"]}</h1>
      {data["image_url"] && <img src={data["image_url"]} alt="" className="mt-8 w-full rounded-lg border border-border" />}
      <div className="mt-8 whitespace-pre-line leading-relaxed text-muted-foreground">{data["content"]}</div>
    </Container>
  );
}
