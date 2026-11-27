import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, MapPin, Search, Ticket } from "lucide-react";
import { Container, Empty, Loading, PageHeader, SectionTitle } from "@/components/site/ui";
import { ContinentChips } from "@/components/site/country-picker";
import { WorldMap, type MapStop } from "@/components/site/world-map";
import { eventsQuery, ticketTypesQuery, type Row } from "@/lib/queries";
import { sb } from "@/lib/db";
import { flag, findCountry } from "@/lib/countries";
import { groupStops, lowestPrice, type StopPhase } from "@/lib/tour-status";
import { meta } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/world-tour")({
  head: () => meta("World Tour", "World Tour — ZONÉ Official"),
  component: WorldTourPage,
});

const PHASE_STYLE: Record<StopPhase, string> = {
  upcoming: "border-success/40 text-success",
  ongoing: "border-success/40 text-success",
  "sold-out": "border-warning/40 text-warning",
  completed: "border-border text-muted-foreground",
  cancelled: "border-border text-muted-foreground",
  tba: "border-primary/40 text-primary",
};

function money(value: number | null): string {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 }).format(value);
}

function dayLabel(value: unknown, timeZone: string): string {
  const date = new Date(String(value ?? ""));
  if (Number.isNaN(date.getTime())) return "Date to be announced";
  try {
    return new Intl.DateTimeFormat("en", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone,
    }).format(date);
  } catch {
    return date.toDateString();
  }
}

function timeLabel(value: unknown, timeZone: string): string {
  const date = new Date(String(value ?? ""));
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit", timeZone, timeZoneName: "short" }).format(date);
  } catch {
    return "";
  }
}

function WorldTourPage() {
  const events = useQuery(eventsQuery);
  const tickets = useQuery(ticketTypesQuery);
  const [continent, setContinent] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState<string | null>(null);

  // Tour identity is optional: the page renders with brand defaults if the setting is unavailable.
  const tour = useQuery({
    queryKey: ["public-tour-identity"],
    retry: false,
    queryFn: async () => {
      try {
        const { data } = await sb.from("site_settings").select("payload").eq("key", "admin.tour").maybeSingle();
        return ((data as Row | null)?.["payload"] ?? null) as Row | null;
      } catch {
        return null;
      }
    },
  });

  const ticketsByEvent = useMemo(() => {
    const map = new Map<string, Row[]>();
    for (const ticket of tickets.data ?? []) {
      const key = String(ticket["event_id"]);
      map.set(key, [...(map.get(key) ?? []), ticket]);
    }
    return map;
  }, [tickets.data]);

  const resolve = useMemo(
    () => (event: Row) => {
      const found = findCountry(event["country"]);
      return {
        code: found?.code ?? "",
        name: found?.name ?? String(event["country"] ?? "Unconfirmed"),
        continent: found?.continent ?? "Other",
      };
    },
    [],
  );

  const groups = useMemo(() => groupStops(events.data ?? [], ticketsByEvent, resolve), [events.data, ticketsByEvent, resolve]);

  const counts = useMemo(
    () => Object.fromEntries(groups.map((group) => [group.continent, group.countries.length])),
    [groups],
  );

  const mapStops = useMemo<MapStop[]>(
    () =>
      groups.flatMap((group) =>
        group.countries
          .filter((entry) => entry.code)
          .map((entry) => ({
            code: entry.code,
            name: entry.name,
            phase: entry.phase,
            stops: entry.stops.length,
            nextDate: entry.nextDate,
          })),
      ),
    [groups],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return groups
      .filter((group) => (continent ? group.continent === continent : true))
      .map((group) => ({
        ...group,
        countries: group.countries.filter((entry) => {
          if (country && entry.code !== country) return false;
          if (!needle) return true;
          if (entry.name.toLowerCase().includes(needle)) return true;
          return entry.stops.some((stop) =>
            [stop.event["city"], stop.event["venue"], stop.event["event_name"]]
              .map((value) => String(value ?? "").toLowerCase())
              .some((value) => value.includes(needle)),
          );
        }),
      }))
      .filter((group) => group.countries.length > 0);
  }, [groups, continent, country, query]);

  const totals = useMemo(() => {
    const stops = groups.reduce((total, group) => total + group.countries.reduce((sum, entry) => sum + entry.stops.length, 0), 0);
    const upcoming = groups
      .flatMap((group) => group.countries.flatMap((entry) => entry.stops))
      .filter((stop) => stop.status.phase === "upcoming" || stop.status.phase === "ongoing")
      .map((stop) => new Date(String(stop.event["event_date"])))
      .filter((date) => !Number.isNaN(date.getTime()))
      .sort((a, b) => a.getTime() - b.getTime());
    return { stops, countries: mapStops.length, continents: groups.length, next: upcoming[0] ?? null };
  }, [groups, mapStops.length]);

  const loading = events.isLoading || tickets.isLoading;
  const tourTitle = String(tour.data?.["title"] ?? "ZONÉ WORLD TOUR");
  const tourTagline = String(tour.data?.["tagline"] ?? tour.data?.["subtitle"] ?? "");
  const tourAnnouncement = String(tour.data?.["announcement"] ?? "");

  return (
    <>
      <PageHeader eyebrow="CM ENTERTAINMENT" title={tourTitle} subtitle={tourTagline || "Confirmed destinations, venues and ticket windows — updated by the ZONÉ team."}>
        {tourAnnouncement && <p className="mt-4 max-w-2xl text-sm text-muted-foreground">{tourAnnouncement}</p>}
      </PageHeader>

      <Container className="space-y-10 py-12">
        {loading ? (
          <Loading label="Loading tour destinations" />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Confirmed countries", value: totals.countries },
                { label: "Stops on sale", value: totals.stops },
                { label: "Continents", value: totals.continents },
                {
                  label: "Next stop",
                  value: totals.next ? new Intl.DateTimeFormat("en", { day: "numeric", month: "short" }).format(totals.next) : "—",
                },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg border border-border bg-card p-4">
                  <p className="font-display text-2xl font-bold">{stat.value}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-widest text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>

            <section className="rounded-xl border border-border bg-card/60 p-4 sm:p-6">
              <SectionTitle title="Tour map" eyebrow="Only published destinations appear" />
              <WorldMap stops={mapStops} selected={country} onSelect={setCountry} className="mt-4" />
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <ContinentChips active={continent} counts={counts} onSelect={(value) => setContinent(value)} />
                {country && (
                  <button
                    type="button"
                    onClick={() => setCountry(null)}
                    className="rounded-full border border-primary/50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary"
                  >
                    Clear country filter
                  </button>
                )}
              </div>
            </section>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <SectionTitle title="Destinations" eyebrow={`${totals.countries} countries · ${totals.stops} stops`} />
              <label className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search city, country or venue"
                  className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-primary sm:w-72"
                />
              </label>
            </div>

            {visible.length === 0 ? (
              <Empty
                title={totals.stops === 0 ? "Tour dates are being confirmed" : "No destination matches your filters"}
                body={
                  totals.stops === 0
                    ? "Newly published destinations appear here automatically as soon as the ZONÉ team confirms them."
                    : "Try another country, continent or search term."
                }
              />
            ) : (
              <div className="space-y-10">
                {visible.map((group) => (
                  <section key={group.continent} className="space-y-4">
                    <div className="flex items-baseline justify-between border-b border-border pb-2">
                      <h2 className="font-display text-lg font-bold uppercase tracking-wide">{group.continent}</h2>
                      <span className="text-xs uppercase tracking-widest text-muted-foreground">
                        {group.countries.length} {group.countries.length === 1 ? "country" : "countries"} · {group.stops} stops
                      </span>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      {group.countries.map((entry) => (
                        <article key={entry.code || entry.name} className="overflow-hidden rounded-xl border border-border bg-card">
                          <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
                            <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wide">
                              <span className="text-lg leading-none">{entry.code ? flag(entry.code) : "🌐"}</span>
                              {entry.name}
                            </h3>
                            <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider", PHASE_STYLE[entry.phase])}>
                              {entry.stops.length} {entry.stops.length === 1 ? "stop" : "stops"}
                            </span>
                          </header>

                          <ul className="divide-y divide-border">
                            {entry.stops.map((stop) => {
                              const tz = String(stop.event["payload"]?.["timezone"] ?? "");
                              const from = lowestPrice(stop.tickets);
                              return (
                                <li key={String(stop.event["id"])} className="p-4">
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="flex items-center gap-1.5 font-display text-base font-bold uppercase">
                                        <MapPin className="h-3.5 w-3.5 text-primary" />
                                        {stop.event["city"]}
                                      </p>
                                      <p className="mt-0.5 truncate text-sm text-muted-foreground">{stop.event["venue"]}</p>
                                    </div>
                                    <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider", PHASE_STYLE[stop.status.phase])}>
                                      {stop.status.label}
                                    </span>
                                  </div>

                                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                      <CalendarDays className="h-3.5 w-3.5" />
                                      {dayLabel(stop.event["event_date"], tz || "UTC")}
                                    </span>
                                    {timeLabel(stop.event["event_date"], tz || "UTC") && <span>{timeLabel(stop.event["event_date"], tz || "UTC")}</span>}
                                    <span className="flex items-center gap-1">
                                      <Ticket className="h-3.5 w-3.5" />
                                      {from != null ? `From ${money(from)}` : "Pricing to be announced"}
                                    </span>
                                  </p>

                                  <Link
                                    to="/tour/$eventId"
                                    params={{ eventId: String(stop.event["slug"] ?? stop.event["id"]) }}
                                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-primary hover:underline"
                                  >
                                    {stop.status.canReserve ? "View tickets & reserve" : "View event details"} →
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </article>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </>
        )}
      </Container>
    </>
  );
}
