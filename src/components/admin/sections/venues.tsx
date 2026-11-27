import { Building2 } from "lucide-react";
import { useSiteSetting, type Row } from "@/lib/admin";
import { AdminPage, ListEditor, Notice, Panel, type ColumnSpec, type FieldSpec } from "../ui";
import { useRows } from "./common";

const DEFAULTS = { countries: [] as Row[], cities: [] as Row[], venues: [] as Row[] };

const VENUE_FIELDS: FieldSpec[] = [
  { key: "name", label: "Venue name", required: true, placeholder: "e.g. SM Mall of Asia Arena" },
  { key: "city", label: "City", required: true },
  { key: "country", label: "Country", type: "country", required: true },
  { key: "timezone", label: "Local timezone", type: "timezone" },
  { key: "capacity", label: "Capacity", type: "number", step: "1" },
  { key: "address", label: "Address" },
  { key: "contact", label: "Venue contact", placeholder: "Name, phone or email" },
  { key: "status", label: "Status", type: "select", options: ["Prospect", "Negotiating", "Confirmed", "Cancelled"] },
  { key: "notes", label: "Notes", type: "textarea" },
];

const COLUMNS: ColumnSpec[] = [
  { key: "name", label: "Venue", render: (row) => <span className="font-medium">{String(row.name ?? "—")}</span> },
  { key: "city", label: "City" },
  { key: "country", label: "Country" },
  { key: "timezone", label: "Timezone" },
  { key: "capacity", label: "Capacity", render: (row) => (row.capacity ? Number(row.capacity).toLocaleString() : "—") },
  { key: "status", label: "Status" },
];

export function VenuesSection() {
  const directory = useSiteSetting("admin.directory", DEFAULTS);
  const events = useRows("tour_events");
  const usedVenues = new Set((events.data ?? []).map((row) => String(row.venue ?? "").trim()).filter(Boolean));

  return (
    <AdminPage
      eyebrow="World Tour"
      title="Concert Venues"
      description="Venue directory with capacity and negotiation status. Events select a venue by name, so keep names consistent."
    >
      <Notice title="Venue names must match events" tone="info">
        When an event references a venue name that exists here, the venue details are reused on the public tour page.
      </Notice>

      <ListEditor
        title="Venues"
        description={`${directory.value.venues.length} venue(s) in the directory · ${usedVenues.size} used by events`}
        items={directory.value.venues}
        onChange={(items) => directory.save({ ...directory.value, venues: items })}
        fields={VENUE_FIELDS}
        columns={COLUMNS}
        searchKeys={["name", "city", "country", "status"]}
        defaults={{ status: "Prospect" }}
        addLabel="Add venue"
        emptyLabel="No venues added yet"
      />

      <Panel title="Venues referenced by events" description="Read only — edit the event to change its venue.">
        {usedVenues.size === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No events have a venue yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {[...usedVenues].map((venue) => {
              const known = directory.value.venues.some((row) => String(row.name ?? "").toLowerCase() === venue.toLowerCase());
              return (
                <li key={venue} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                  {venue}
                  {!known && <span className="text-warning">· not in directory</span>}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </AdminPage>
  );
}
