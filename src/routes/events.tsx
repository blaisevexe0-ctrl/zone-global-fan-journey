import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { eventsQuery, ticketTypesQuery, type Row } from "@/lib/queries";
import { EventCard } from "@/components/site/cards";
import { PageHeader, Container, Empty, Loading } from "@/components/site/ui";
import { isPublishedEvent, stopStatus, type StopPhase } from "@/lib/tour-status";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/events")({
  head: () => meta("Events", "Every published ZONÉ event, concert and show date."),
  component: EventsPage,
});

const FILTERS: { label: string; value: StopPhase | "all" }[] = [
  { label: "All", value: "all" },
  { label: "On sale", value: "upcoming" },
  { label: "Show day", value: "ongoing" },
  { label: "Sold out", value: "sold-out" },
  { label: "Completed", value: "completed" },
];

function EventsPage() {
  const events = useQuery(eventsQuery);
  const types = useQuery(ticketTypesQuery);
  const [phase, setPhase] = useState<StopPhase | "all">("all");
  const [term, setTerm] = useState("");

  const ticketsByEvent = new Map<string, Row[]>();
  for (const t of (types.data ?? []) as Row[]) {
    const key = String(t["event_id"] ?? "");
    ticketsByEvent.set(key, [...(ticketsByEvent.get(key) ?? []), t]);
  }

  const rows = ((events.data ?? []) as Row[])
    .filter(isPublishedEvent)
    .map((event) => ({ event, status: stopStatus(event, ticketsByEvent.get(String(event["id"])) ?? []) }))
    .filter(({ event, status }) => {
      if (phase !== "all" && status.phase !== phase) return false;
      if (!term) return true;
      const haystack = `${event["city"] ?? ""} ${event["country"] ?? ""} ${event["venue"] ?? ""} ${event["event_name"] ?? ""}`.toLowerCase();
      return haystack.includes(term.toLowerCase());
    })
    .sort((a, b) => new Date(String(a.event["event_date"] ?? 0)).getTime() - new Date(String(b.event["event_date"] ?? 0)).getTime());

  return (
    <>
      <PageHeader
        eyebrow="Tour"
        title="Events"
        subtitle="Every published ZONÉ event. Unconfirmed or unpublished dates are never listed here."
      />
      <Container>
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setPhase(f.value)}
                className={
                  phase === f.value
                    ? "rounded-full border border-primary bg-primary px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground"
                    : "rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground hover:text-foreground"
                }
              >
                {f.label}
              </button>
            ))}
          </div>
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search city, country or venue"
            aria-label="Search events"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm sm:w-72"
          />
        </div>

        {events.isLoading ? (
          <Loading label="Loading events" />
        ) : events.error ? (
          <Empty title="Events could not be loaded" body="Please refresh the page and try again." />
        ) : rows.length === 0 ? (
          <Empty
            title="No published events"
            body="New dates appear here as soon as CM ENTERTAINMENT publishes them."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map(({ event }) => (
              <EventCard key={String(event["id"])} ev={event} />
            ))}
          </div>
        )}
      </Container>
    </>
  );
}
