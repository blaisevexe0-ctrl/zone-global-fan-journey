import { CalendarDays } from "lucide-react";
import { EVENT_STATUS_OPTIONS, type Row } from "@/lib/admin";
import { dateTime } from "@/lib/format";
import { primaryTimezone } from "@/lib/countries";
import { AdminPage, CrudPanel, Notice, Pill, type ColumnSpec, type FieldSpec } from "../ui";
import { PublishToggle, useRows } from "./common";

const FIELDS: FieldSpec[] = [
  { key: "event_name", label: "Event name", required: true, placeholder: "ZONÉ BOY Live in Manila" },
  { key: "slug", label: "URL slug", hint: "Leave blank to keep the generated slug" },
  { key: "country", label: "Country", type: "country", required: true, hint: "All 249 countries and territories are selectable." },
  { key: "city", label: "City", required: true, hint: "Any city worldwide — add it in Countries and Cities to reuse it." },
  { key: "venue", label: "Venue", hint: "Matching a venue in Concert Venues reuses its details." },
  { key: "event_date", label: "Event date and local time", type: "datetime", required: true },
  { key: "status", label: "Publishing status", type: "select", options: EVENT_STATUS_OPTIONS, hint: "Only published statuses appear on the public site." },
  { key: "timezone", label: "Local timezone", type: "timezone", hint: "Local show time is displayed in this IANA timezone." },
  { key: "presale_start", label: "Presale opens", type: "datetime" },
  { key: "general_sale_start", label: "General sale opens", type: "datetime" },
  { key: "sale_end", label: "Sales close", type: "datetime" },
  { key: "salesControl", label: "Sales control", type: "select", options: ["scheduled", "open", "paused", "closed"], hint: "Paused blocks new reservations without unpublishing the event." },
  { key: "posterUrl", label: "Poster image", type: "image" },
  { key: "description", label: "Public description", type: "textarea", full: true },
];

const COLUMNS: ColumnSpec[] = [
  { key: "event_name", label: "Event", render: (row) => <span className="font-medium">{String(row.event_name ?? "—")}</span> },
  { key: "city", label: "Destination", render: (row) => [row.city, row.country].filter(Boolean).join(", ") || "—" },
  { key: "venue", label: "Venue" },
  { key: "event_date", label: "Date", render: (row) => dateTime(row.event_date) },
  { key: "status", label: "Status", render: (row) => <Pill>{String(row.status ?? "Draft")}</Pill> },
];

function toForm(row: Row): Row {
  return {
    ...row,
    salesControl: row.payload?.salesControl ?? "scheduled",
    timezone: row.payload?.timezone ?? primaryTimezone(row.country),
    posterUrl: row.payload?.posterUrl ?? "",
    description: row.payload?.description ?? "",
  };
}

function toPayload(values: Row, row: Row | null): Row {
  const { salesControl, timezone, posterUrl, description, ...rest } = values;
  return {
    ...rest,
    payload: { ...(row?.payload ?? {}), salesControl, timezone, posterUrl, description },
  };
}

export function EventsSection() {
  const tickets = useRows("ticket_types");
  const ticketRows = tickets.data ?? [];
  const events = useRows("tour_events");
  const eventRows = events.data ?? [];
  const published = eventRows.filter((row) => !/^(draft|unpublished)$/i.test(String(row.status ?? ""))).length;
  const statusCount = (status: string) => eventRows.filter((row) => String(row.status ?? "Draft") === status).length;

  return (
    <AdminPage
      eyebrow="World Tour"
      title="Events Management"
      description="Create concerts with local dates, ticket categories, publishing status and sales control. Unconfirmed destinations stay as drafts."
    >
      <Notice title="Publishing is explicit" tone="info">
        New events are created as <strong>Draft</strong>. Set a published status (Upcoming, Presale Open, General Sale Open…) to show the concert and start accepting reservations.
      </Notice>

      <CrudPanel
        table="tour_events"
        title="Concert events"
        description="Every save writes to Supabase tour_events. Reservation counts are available in Reservations."
        order={{ column: "event_date", ascending: true }}
        fields={FIELDS}
        columns={COLUMNS}
        searchKeys={["event_name", "city", "country", "venue", "status"]}
        filters={[{ key: "status", label: "Status", options: EVENT_STATUS_OPTIONS }]}
        defaults={{ status: "Draft", salesControl: "scheduled", timezone: "Asia/Manila" }}
        toForm={toForm}
        toPayload={toPayload}
        createLabel="New event"
        emptyLabel="No events yet — create the first concert."
        invalidateKeys={["events"]}
        rowActions={(row) => (
          <div className="flex items-center justify-end gap-2">
            <span className="text-[11px] text-muted-foreground">{ticketRows.filter((ticket) => ticket.event_id === row.id).length} categories</span>
            <PublishToggle table="tour_events" row={row} invalidateKeys={["events"]} />
          </div>
        )}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {["Draft", "Upcoming", "Presale Open", "General Sale Open", "Sold Out"].map((status) => (
          <div key={status} className="rounded-xl border border-border bg-card px-4 py-3 text-sm">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{status}</p>
            <p className="mt-1 font-display text-xl tabular-nums">{statusCount(status)}</p>
          </div>
        ))}
      </div>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <CalendarDays className="h-3.5 w-3.5" /> {eventRows.length} events · {published} published on the public World Tour page. Prices are managed in{" "}
        <a href="/admin/tickets" className="underline decoration-dotted">Ticket Management</a>.
      </p>
    </AdminPage>
  );
}
