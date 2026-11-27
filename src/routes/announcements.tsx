import { createFileRoute, Link, Outlet, useMatchRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { announcementsQuery } from "@/lib/queries";
import { Container, Empty, Loading, PageHeader } from "@/components/site/ui";
import { Input } from "@/components/ui/input";
import { dateOnly } from "@/lib/format";
import { meta } from "@/lib/seo";

export function NewsList({ title, subtitle }: { title: string; subtitle: string }) {
  const { data, isLoading } = useQuery(announcementsQuery);
  const [term, setTerm] = useState("");
  const rows = (data ?? []).filter((a) => (a["title"] + " " + (a["content"] ?? "")).toLowerCase().includes(term.toLowerCase()));
  return (
    <>
      <PageHeader eyebrow="Official" title={title} subtitle={subtitle} />
      <Container className="max-w-4xl">
        <Input placeholder="Search announcements" value={term} onChange={(e) => setTerm(e.target.value)} className="mb-6" aria-label="Search announcements" />
        {isLoading ? <Loading /> : rows.length === 0 ? <Empty title="No announcements found" /> : (
          <div className="space-y-4">
            {rows.map((a) => (
              <Link key={a["id"]} to="/announcements/$id" params={{ id: String(a["id"]) }} className="block rounded-lg border border-border bg-card p-6 hover:border-primary/50">
                <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{a["category"] ?? "Notice"} · {dateOnly(a["published_at"] ?? a["created_at"])}</p>
                <p className="mt-2 font-display text-lg font-bold uppercase">{a["title"]}</p>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{a["content"]}</p>
              </Link>
            ))}
          </div>
        )}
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
