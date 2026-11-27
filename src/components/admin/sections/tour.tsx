import { useState } from "react";
import { Globe2, Ticket, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { useSiteSetting, type Row } from "@/lib/admin";
import { errMsg } from "@/lib/db";
import { dateTime, money } from "@/lib/format";
import { AdminPage, Button, Notice, Panel, Pill, RecordForm, StatCard, type FieldSpec } from "../ui";
import { PublishToggle, useRows } from "./common";

const TOUR_DEFAULTS = {
  title: "ZONÉ BOY — WORLD TOUR",
  subtitle: "Global Fan Journey",
  season: "",
  announcement: "",
};

const TOUR_FIELDS: FieldSpec[] = [
  { key: "title", label: "Tour title", required: true },
  { key: "subtitle", label: "Subtitle" },
  { key: "season", label: "Season / leg", placeholder: "e.g. 2026 World Tour — Leg 1" },
  { key: "announcement", label: "Tour announcement", type: "textarea", hint: "Shown on the public tour page. Leave empty to hide." },
];

export function TourSection() {
  const tour = useSiteSetting("admin.tour", TOUR_DEFAULTS);
  const events = useRows("tour_events", { column: "event_date", ascending: true });
  const reservations = useRows("ticket_orders");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const rows = events.data ?? [];
  const resRows = reservations.data ?? [];
  const countries = new Set(rows.map((row) => String(row.country ?? "").trim()).filter(Boolean));
  const upcoming = rows.filter((row) => String(row.event_date ?? "").slice(0, 10) >= new Date().toISOString().slice(0, 10));
  const live = rows.filter((row) => !/unpublished|draft/i.test(String(row.status ?? "")));
  const paid = resRows.filter((row) => String(row.payment_status ?? "").toLowerCase() === "paid");

  async function save(values: Row) {
    setBusy(true);
    try {
      await tour.save({ ...TOUR_DEFAULTS, ...(tour.value as object), ...values } as typeof TOUR_DEFAULTS);
      setEditing(false);
      toast.success("Tour details saved");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminPage
      eyebrow="World Tour"
      title="World Tour Management"
      description="The tour hub: identity, legs, per-event publishing and reservation performance. Events themselves are created in Events Management."
      actions={
        <>
          <a href="/admin/events" className="rounded-lg border border-border px-3 py-2 text-xs font-semibold uppercase tracking-wider hover:bg-secondary">Manage events</a>
          <Button size="sm" onClick={() => setEditing(true)}>Edit tour details</Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Tour events" value={rows.length} hint={`${live.length} published`} icon={<Globe2 className="h-4 w-4" />} />
        <StatCard label="Upcoming" value={upcoming.length} hint="From today onward" icon={<Ticket className="h-4 w-4" />} />
        <StatCard label="Countries" value={countries.size} hint="Distinct event countries" icon={<Globe2 className="h-4 w-4" />} />
        <StatCard label="Confirmed revenue" value={money(paid.reduce((total, row) => total + Number(row.total_amount ?? 0), 0))} hint={`${paid.length} paid reservations`} icon={<TrendingUp className="h-4 w-4" />} tone="success" />
      </div>

      <Panel title="Tour identity" description="Saved to site_settings under admin.tour and used by the public tour page.">
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Title</p>
            <p className="font-medium">{tour.value.title || "—"}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Subtitle</p>
            <p className="font-medium">{tour.value.subtitle || "—"}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Season</p>
            <p className="font-medium">{tour.value.season || "—"}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Announcement</p>
            <p className="text-muted-foreground">{tour.value.announcement || "—"}</p>
          </div>
        </div>
        {editing && (
          <div className="mt-4 border-t border-border pt-4">
            <RecordForm
              fields={TOUR_FIELDS}
              initial={tour.value as Row}
              submitLabel="Save tour details"
              onSubmit={async (values) => {
                if (busy) return;
                await save(values);
              }}
              onCancel={() => setEditing(false)}
            />
          </div>
        )}
      </Panel>

      <Panel title="Events and availability" description="Publish or unpublish an event and review reservations per event. Unconfirmed destinations are never treated as scheduled concerts.">
        {events.isLoading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Loading events…</p>
        ) : rows.length === 0 ? (
          <Notice title="No tour events yet" tone="info">Create your first concert in Events Management, then publish it here.</Notice>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-2 py-2 font-semibold">Event</th>
                  <th className="px-2 py-2 font-semibold">Destination</th>
                  <th className="px-2 py-2 font-semibold">Date</th>
                  <th className="px-2 py-2 font-semibold">Status</th>
                  <th className="px-2 py-2 text-right font-semibold">Reservations</th>
                  <th className="px-2 py-2 text-right font-semibold">Publishing</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((event) => {
                  const eventReservations = resRows.filter((row) => row.event_id === event.id);
                  return (
                    <tr key={String(event.id)} className="border-b border-border/60 last:border-0">
                      <td className="px-2 py-2.5 font-medium">{String(event.event_name ?? "Untitled")}</td>
                      <td className="px-2 py-2.5 text-muted-foreground">{[event.city, event.country].filter(Boolean).join(", ") || "—"}</td>
                      <td className="px-2 py-2.5 text-muted-foreground">{dateTime(event.event_date)}</td>
                      <td className="px-2 py-2.5"><Pill>{String(event.status ?? "Draft")}</Pill></td>
                      <td className="px-2 py-2.5 text-right tabular-nums">
                        <a href="/admin/reservations" className="underline decoration-dotted">{eventReservations.length}</a>
                      </td>
                      <td className="px-2 py-2.5 text-right"><PublishToggle table="tour_events" row={event} invalidateKeys={["events"]} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </AdminPage>
  );
}
