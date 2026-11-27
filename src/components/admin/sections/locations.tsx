import { MapPin } from "lucide-react";
import { useSiteSetting, type Row } from "@/lib/admin";
import { CONTINENT_ORDER, COUNTRIES, findCountry, flag } from "@/lib/countries";
import { AdminPage, ListEditor, Notice, Panel, Pill, type ColumnSpec, type FieldSpec } from "../ui";
import { useRows } from "./common";

const DIRECTORY_DEFAULTS = { countries: [] as Row[], cities: [] as Row[], venues: [] as Row[] };

const STATUS = ["Planning", "Announced", "Confirmed", "On Hold", "Cancelled"];

const COUNTRY_FIELDS: FieldSpec[] = [
  { key: "name", label: "Country", type: "country", required: true, hint: "Every country and territory worldwide is selectable." },
  { key: "region", label: "Continent / region", hint: "Filled from the selected country's continent." },
  { key: "status", label: "Destination status", type: "select", options: STATUS, hint: "Planning entries are never shown as scheduled concerts." },
  { key: "notes", label: "Internal notes", type: "textarea" },
];

const CITY_FIELDS: FieldSpec[] = [
  { key: "name", label: "City", required: true, placeholder: "e.g. Manila" },
  { key: "country", label: "Country", type: "country", required: true },
  { key: "timezone", label: "Local timezone", type: "timezone" },
  { key: "status", label: "Destination status", type: "select", options: STATUS },
  { key: "notes", label: "Internal notes", type: "textarea" },
];

export function LocationsSection() {
  const directory = useSiteSetting("admin.directory", DIRECTORY_DEFAULTS);
  const events = useRows("tour_events");
  const eventRows = events.data ?? [];

  const countryColumns: ColumnSpec[] = [
    {
      key: "name",
      label: "Country",
      render: (row) => {
        const match = findCountry(row.name);
        return (
          <span className="font-medium">
            <span className="mr-1.5">{match ? flag(match.code) : "🌐"}</span>
            {String(row.name ?? "—")}
          </span>
        );
      },
    },
    { key: "region", label: "Region" },
    { key: "status", label: "Status", render: (row) => <Pill>{String(row.status ?? "Planning")}</Pill> },
  ];

  const cityColumns: ColumnSpec[] = [
    { key: "name", label: "City", render: (row) => <span className="font-medium">{String(row.name ?? "—")}</span> },
    { key: "country", label: "Country" },
    { key: "timezone", label: "Timezone" },
    { key: "status", label: "Status", render: (row) => <Pill>{String(row.status ?? "Planning")}</Pill> },
  ];

  // Destinations that already have events are read-only here; they come from real tour_events rows.
  const fromEvents = new Map<string, { country: string; city: string; events: number }>();
  for (const event of eventRows) {
    const country = String(event.country ?? "").trim();
    const city = String(event.city ?? "").trim();
    if (!country && !city) continue;
    const key = `${country}|${city}`;
    const existing = fromEvents.get(key);
    fromEvents.set(key, { country, city, events: (existing?.events ?? 0) + 1 });
  }

  return (
    <AdminPage
      eyebrow="World Tour"
      title="Countries and Cities"
      description="Maintain the destination directory used when creating events. Adding a country or city here does not schedule a concert."
    >
      <Notice title="Destination status is not a concert announcement" tone="info">
        Only events published in Events Management appear as scheduled concerts on the public site. Keep unconfirmed destinations on “Planning”.
      </Notice>

      <Panel title="Worldwide coverage" description="All countries and territories are available in every country picker — nothing is limited to a preset list.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {CONTINENT_ORDER.map((continent) => {
            const total = COUNTRIES.filter((country) => country.continent === continent).length;
            const added = directory.value.countries.filter((row) => findCountry(row.name)?.continent === continent).length;
            return (
              <div key={continent} className="rounded-lg border border-border bg-background px-3 py-2">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{continent}</p>
                <p className="mt-1 font-display text-lg tabular-nums">{added}<span className="text-xs text-muted-foreground"> / {total}</span></p>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {COUNTRIES.length} countries and territories available · {directory.value.countries.length} in your directory · {directory.value.cities.length} cities · {directory.value.venues.length} venues.
        </p>
      </Panel>

      <ListEditor
        title="Countries"
        description="Every country ZONÉ may tour. Stored in site_settings (admin.directory)."
        items={directory.value.countries}
        onChange={(items) => directory.save({ ...directory.value, countries: items })}
        fields={COUNTRY_FIELDS}
        columns={countryColumns}
        searchKeys={["name", "region", "status"]}
        defaults={{ status: "Planning" }}
        addLabel="Add country"
        emptyLabel="No countries added yet"
      />

      <ListEditor
        title="Cities"
        description="Cities linked to a country, with the same destination statuses."
        items={directory.value.cities}
        onChange={(items) => directory.save({ ...directory.value, cities: items })}
        fields={CITY_FIELDS}
        columns={cityColumns}
        searchKeys={["name", "country", "status"]}
        defaults={{ status: "Planning", timezone: "" }}
        addLabel="Add city"
        emptyLabel="No cities added yet"
      />

      <Panel title="Destinations used by existing events" description="Derived from tour_events records — read only.">
        {fromEvents.size === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No events reference a country or city yet.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-2 py-2 font-semibold">Country</th>
                  <th className="px-2 py-2 font-semibold">City</th>
                  <th className="px-2 py-2 text-right font-semibold">Events</th>
                </tr>
              </thead>
              <tbody>
                {[...fromEvents.values()].map((entry) => (
                  <tr key={`${entry.country}-${entry.city}`} className="border-b border-border/60 last:border-0">
                    <td className="px-2 py-2.5">{entry.country || "—"}</td>
                    <td className="px-2 py-2.5 flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-muted-foreground" />{entry.city || "—"}</td>
                    <td className="px-2 py-2.5 text-right tabular-nums">{entry.events}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </AdminPage>
  );
}
