import { createFileRoute, Link, Outlet, useMatchRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { announcementsQuery } from "@/lib/queries";
import { Container, Empty, Loading, PageHeader } from "@/components/site/ui";
import { Input } from "@/components/ui/input";
import { dateOnly } from "@/lib/format";
import { meta } from "@/lib/seo";

type AnnRow = Record<string, unknown>;

/** Matches a search term against an announcement's title, body and category. */
export function filterAnnouncements(rows: AnnRow[], term: string) {
  const needle = term.trim().toLowerCase();
  if (needle === "") return rows;
  return rows.filter((row) =>
    [row["title"], row["content"], row["category"]]
      .map((value) => String(value ?? "").toLowerCase())
      .some((value) => value.includes(needle)),
  );
}

export function AnnouncementsBrowser({
  rows,
  isLoading,
  isError,
  onRetry,
  renderItem,
}: {
  rows: AnnRow[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  renderItem: (row: AnnRow) => ReactNode;
}) {
  const [term, setTerm] = useState("");
  const needle = term.trim();
  const visible = filterAnnouncements(rows, term);

  return (
    <>
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Input
            placeholder="Search announcements"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="pr-9"
            aria-label="Search announcements"
          />
          {term !== "" && (
            <button
              type="button"
              onClick={() => setTerm("")}
              aria-label="Clear search field"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {needle !== "" && (
          <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground" aria-live="polite">
            {visible.length} {visible.length === 1 ? "result" : "results"}
          </p>
        )}
      </div>

      {isLoading ? (
        <Loading />
      ) : isError ? (
        <Empty
          title="Announcements could not be loaded"
          body="Please check your connection and try again."
          action={
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md border border-border px-4 py-2 text-[11px] font-semibold uppercase tracking-widest hover:bg-accent"
            >
              Try again
            </button>
          }
        />
      ) : visible.length === 0 ? (
        needle !== "" ? (
          <Empty
            title="No results found"
            body={`No announcement matches “${needle}”. Try a different keyword, or clear the search to see every announcement.`}
            action={
              <button
                type="button"
                onClick={() => setTerm("")}
                className="rounded-md border border-border px-4 py-2 text-[11px] font-semibold uppercase tracking-widest hover:bg-accent"
              >
                Clear search
              </button>
            }
          />
        ) : (
          <Empty title="No announcements yet" body="Official notices will appear here once CM ENTERTAINMENT publishes them." />
        )
      ) : (
        <div className="space-y-4">
          {visible.map((row) => (
            <div key={String(row["id"])}>{renderItem(row)}</div>
          ))}
        </div>
      )}
    </>
  );
}

export function NewsList({ title, subtitle }: { title: string; subtitle: string }) {
  const { data, isLoading, isError, refetch } = useQuery(announcementsQuery);

  return (
    <>
      <PageHeader eyebrow="Official" title={title} subtitle={subtitle} />
      <Container className="max-w-4xl">
        <AnnouncementsBrowser
          rows={data ?? []}
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
          renderItem={(a) => (
            <Link
              to="/announcements/$id"
              params={{ id: String(a["id"]) }}
              className="block rounded-lg border border-border bg-card p-6 hover:border-primary/50"
            >
              <p className="text-[11px] uppercase tracking-widest text-muted-foreground">
                {String(a["category"] ?? "Notice")} · {dateOnly((a["published_at"] ?? a["created_at"]) as string | null)}
              </p>
              <p className="mt-2 font-display text-lg font-bold uppercase">{String(a["title"] ?? "")}</p>
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{String(a["content"] ?? "")}</p>
            </Link>
          )}
        />
      </Container>
    </>
  );
}

export const Route = createFileRoute("/announcements")({
  head: () => meta("Announcements", "Official announcements from CM ENTERTAINMENT."),
  component: () => {
    const match = useMatchRoute();
    if (match({ to: "/announcements/$id", fuzzy: true })) return <Outlet />;
    return <NewsList title="Announcements" subtitle="Official notices from CM ENTERTAINMENT." />;
  },
});
