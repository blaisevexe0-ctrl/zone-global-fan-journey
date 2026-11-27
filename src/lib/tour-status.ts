import { primaryTimezone } from "./countries";
import type { Row } from "./queries";
import { salesState } from "./sales";

/**
 * Destination status for a tour stop.
 *
 * The public World Tour page only renders events whose publishing status is not
 * Draft/Unpublished. Within those, the phase is derived from the real event date,
 * the administrator's sales control and actual ticket availability — never from a
 * hard-coded list of countries.
 */
export type StopPhase = "upcoming" | "ongoing" | "sold-out" | "completed" | "cancelled" | "tba";

export interface StopStatus {
  phase: StopPhase;
  label: string;
  tone: "open" | "soon" | "closed" | "default";
  saleLabel: string;
  canReserve: boolean;
}

const HIDDEN_STATUS = /^(draft|unpublished)$/i;

/** Published statuses are visible on the public site; Draft/Unpublished never are. */
export function isPublishedEvent(event: Row | null | undefined): boolean {
  return !HIDDEN_STATUS.test(String(event?.["status"] ?? "").trim());
}

/** IANA timezone for an event: admin-set value first, then the country's primary zone. */
export function eventTimezone(event: Row | null | undefined): string {
  const stored = String(event?.["payload"]?.["timezone"] ?? "").trim();
  if (stored) return stored;
  return primaryTimezone(event?.["country"]);
}

function localDay(value: string | null | undefined, timeZone: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/** True when every configured ticket category is exhausted, or the admin marked it sold out. */
export function isSoldOut(event: Row | null | undefined, tickets: Row[] = []): boolean {
  const status = String(event?.["status"] ?? "").trim();
  const control = String(event?.["payload"]?.["salesControl"] ?? "").trim();
  if (/^sold out$/i.test(status) || control === "sold_out") return true;
  if (tickets.length === 0) return false;
  return tickets.every((ticket) => {
    const available = ticket["available_quantity"];
    if (available == null) return false;
    return Number(available) <= 0;
  });
}

export function stopStatus(event: Row, tickets: Row[] = [], now = new Date()): StopStatus {
  const status = String(event?.["status"] ?? "").trim();
  const timezone = eventTimezone(event);
  const sale = salesState(
    { status: status || "Upcoming", payload: (event?.["payload"] ?? null) as Record<string, unknown> | null },
    now,
  );
  const today = localDay(now.toISOString(), timezone);
  const eventDay = localDay(event?.["event_date"], timezone);

  if (/^cancelled$/i.test(status)) {
    return { phase: "cancelled", label: "Cancelled", tone: "closed", saleLabel: sale.label, canReserve: false };
  }
  if (/^to be announced$/i.test(status)) {
    return { phase: "tba", label: "To be announced", tone: "soon", saleLabel: sale.label, canReserve: false };
  }
  if (isSoldOut(event, tickets)) {
    return { phase: "sold-out", label: "Sold out", tone: "closed", saleLabel: sale.label, canReserve: false };
  }
  if (eventDay && today && eventDay < today) {
    return { phase: "completed", label: "Completed", tone: "closed", saleLabel: sale.label, canReserve: false };
  }
  if (eventDay && today && eventDay === today) {
    return { phase: "ongoing", label: "Show day", tone: "open", saleLabel: sale.label, canReserve: false };
  }
  return {
    phase: "upcoming",
    label: sale.canTry ? "On sale" : "Upcoming",
    tone: sale.canTry ? "open" : sale.tone === "closed" ? "closed" : "soon",
    saleLabel: sale.label,
    canReserve: sale.canTry && Boolean(event?.["id"]),
  };
}

/** Cheapest priced ticket category for an event, used for the "from" price on cards. */
export function lowestPrice(tickets: Row[]): number | null {
  const prices = tickets.map((ticket) => Number(ticket["price"] ?? 0)).filter((price) => Number.isFinite(price) && price > 0);
  if (prices.length === 0) return null;
  return Math.min(...prices);
}

export interface CountryGroup {
  code: string;
  name: string;
  continent: string;
  stops: { event: Row; status: StopStatus; tickets: Row[] }[];
  phase: StopPhase;
  nextDate: string | null;
}

export interface ContinentGroup {
  continent: string;
  countries: CountryGroup[];
  stops: number;
}

const PHASE_PRIORITY: StopPhase[] = ["ongoing", "upcoming", "tba", "sold-out", "completed", "cancelled"];

function strongestPhase(phases: StopPhase[]): StopPhase {
  for (const phase of PHASE_PRIORITY) if (phases.includes(phase)) return phase;
  return "upcoming";
}

/** Groups published stops by continent, then by country. */
export function groupStops(
  events: Row[],
  ticketsByEvent: Map<string, Row[]>,
  resolve: (event: Row) => { code: string; name: string; continent: string },
  now = new Date(),
): ContinentGroup[] {
  const continents = new Map<string, Map<string, CountryGroup>>();

  for (const event of events) {
    if (!isPublishedEvent(event)) continue;
    const { code, name, continent } = resolve(event);
    const tickets = ticketsByEvent.get(String(event["id"])) ?? [];
    const status = stopStatus(event, tickets, now);

    const countries = continents.get(continent) ?? new Map<string, CountryGroup>();
    const key = code || name;
    const group = countries.get(key) ?? { code, name, continent, stops: [], phase: status.phase, nextDate: null };
    group.stops.push({ event, status, tickets });
    countries.set(key, group);
    continents.set(continent, countries);
  }

  return [...continents.entries()]
    .map(([continent, countries]) => {
      const list = [...countries.values()].map((group) => {
        const sorted = [...group.stops].sort(
          (a, b) => new Date(String(a.event["event_date"])).getTime() - new Date(String(b.event["event_date"])).getTime(),
        );
        const upcoming = sorted.filter((stop) => stop.status.phase === "upcoming" || stop.status.phase === "ongoing");
        return {
          ...group,
          stops: sorted,
          phase: strongestPhase(sorted.map((stop) => stop.status.phase)),
          nextDate: (upcoming[0] ?? sorted[0])?.event["event_date"] ?? null,
        };
      });
      list.sort((a, b) => a.name.localeCompare(b.name, "en"));
      return {
        continent,
        countries: list,
        stops: list.reduce((total, country) => total + country.stops.length, 0),
      };
    })
    .sort((a, b) => b.stops - a.stops || a.continent.localeCompare(b.continent, "en"));
}
