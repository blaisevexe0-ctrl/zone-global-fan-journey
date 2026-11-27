import { CalendarDays } from "lucide-react";
import { EVENT_STATUS_OPTIONS, type Row } from "@/lib/admin";
import { dateTime, money } from "@/lib/format";
import { AdminPage, CrudPanel, Notice, Pill, type ColumnSpec, type FieldSpec } from "../ui";
import { PublishToggle, useRows } from "./common";

const FIELDS: FieldSpec[] = [
  { key: "event_name", label: "Event name", required: true, placeholder: "ZONÉ BOY Live in Manila" },
  { key: "slug", label: "URL slug", hint: "Leave blank to keep the generated slug" },
  { key: "country", label: "Country", required: true },
  { key: "city", label: "City", required: true },
  { key: "venue", label: "Venue" },
  { key: "event_date", label: "Event date and local time", type: "datetime", required: true },
  { key: "status", label: "Publishing status", type: "select", options: EVENT_STATUS_OPTIONS, hint: "Only published statuses appear on the public site." },
  { key: "timezone", label: "Timezone", placeholder: "Asia/Manila" },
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
    timezone: row.payload?.timezone ?? "Asia/Manila",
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

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {["Draft", "Upcoming", "Presale Open", "General Sale Open"].map((status) => {
          const count = 0;
          return (
            <div key={status} className="rounded-xl border border-border bg-card px-4 py-3 text-sm">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{status}</p>
              <p className="mt-1 flex items-center gap-2 font-display text-xl">{count === 0 ? "—" : count}</p>
            </div>
          );
        })}
      </div>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <CalendarDays className="h-3.5 w-3.5" /> Ticket categories are priced in Ticket Management · prices display as {money(0)}.
      </p>
    </AdminPage>
  );
}
