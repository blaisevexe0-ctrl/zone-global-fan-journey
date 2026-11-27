import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { eventsQuery, ticketTypesQuery, type Row } from "@/lib/queries";
import { PageHeader, Container, Empty, Loading, Badge } from "@/components/site/ui";
import { eventTimezone, isPublishedEvent, stopStatus } from "@/lib/tour-status";
import { dateTime } from "@/lib/format";
import { findCountry, flag } from "@/lib/countries";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/schedules")({
  head: () => meta("Schedules", "The full ZONÉ schedule in each venue's local time."),
  component: SchedulesPage,
});

interface Entry {
  event: Row;
  label: string;
  tone: "open" | "soon" | "closed" | "default";
  when: string;
  tz: string;
  month: string;
}

function monthKey(event: Row, tz: string): string {
  const raw = event["event_date"];
  if (!raw) return "Date to be announced";
  const date = new Date(String(raw));
  if (Number.isNaN(date.getTime())) return "Date to be announced";
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: tz, month: "long", year: "numeric" }).format(date);
  } catch {
    return date.toISOString().slice(0, 7);
  }
}

function SchedulesPage() {
  const events = useQuery(eventsQuery);
  const types = useQuery(ticketTypesQuery);

  const ticketsByEvent = new Map<string, Row[]>();
  for (const t of (types.data ?? []) as Row[]) {
    const key = String(t["event_id"] ?? "");
    ticketsByEvent.set(key, [...(ticketsByEvent.get(key) ?? []), t]);
  }

  const entries: Entry[] = ((events.data ?? []) as Row[])
    .filter(isPublishedEvent)
    .map((event) => {
      const status = stopStatus(event, ticketsByEvent.get(String(event["id"])) ?? []);
      const tz = eventTimezone(event);
      return {
        event,
        label: status.label,
        tone: status.tone,
        tz,
        when: dateTime(event["event_date"], tz),
        month: monthKey(event, tz),
      };
    })
    .sort((a, b) => new Date(String(a.event["event_date"] ?? 0)).getTime() - new Date(String(b.event["event_date"] ?? 0)).getTime());

  const groups = entries.reduce<Map<string, Entry[]>>((map, entry) => {
    map.set(entry.month, [...(map.get(entry.month) ?? []), entry]);
    return map;
  }, new Map());

  return (
    <>
      <PageHeader
        eyebrow="Tour"
        title="Schedules"
        subtitle="Every published date, in the local time of the city where it happens."
      />
      <Container>
        {events.isLoading ? (
          <Loading label="Loading schedule" />
        ) : events.error ? (
          <Empty title="The schedule could not be loaded" body="Please refresh the page and try again." />
        ) : entries.length === 0 ? (
          <Empty title="No scheduled dates yet" body="Published dates will appear here in chronological order." />
        ) : (
          <div className="space-y-10">
            {[...groups.entries()].map(([month, list]) => (
              <section key={month}>
                <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-[0.25em] text-muted-foreground">{month}</h2>
                <div className="divide-y divide-border rounded-lg border border-border">
                  {list.map(({ event, label, tone, when, tz }) => {
                    const country = findCountry(event["country"]);
                    return (
                      <div key={String(event["id"])} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                            {country ? flag(country.code) : "🌐"} {country?.name ?? String(event["country"] ?? "")}
                          </p>
                          <p className="mt-1 truncate font-display text-base font-bold uppercase">{String(event["city"] ?? "")}</p>
                          <p className="text-sm text-muted-foreground">
                            {String(event["venue"] ?? "")} · {when}
                          </p>
                          <p className="mt-1 text-[11px] uppercase tracking-widest text-muted-foreground">Local time {tz}</p>
                        </div>
                        <div className="flex items-center gap-3 sm:justify-end">
                          <Badge tone={tone}>{label}</Badge>
                          <Link
                            to="/tour/$eventId"
                            params={{ eventId: String(event["slug"] ?? event["id"]) }}
                            className="rounded-md border border-border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-widest hover:bg-accent"
                          >
                            Details
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </Container>
    </>
  );
}
