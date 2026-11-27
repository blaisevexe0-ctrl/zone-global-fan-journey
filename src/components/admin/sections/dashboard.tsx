import { useQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  BellRing,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Loader2,
  Package,
  Ticket,
  TrendingUp,
  Users,
} from "lucide-react";
import { errMsg } from "@/lib/db";
import { attempt, countRows, listRows, type Row } from "@/lib/admin";
import { dateTime, money } from "@/lib/format";
import { AdminPage, Notice, Panel, Pill, StatCard } from "../ui";

interface Loaded<T> {
  data: T;
  error: string | null;
}

async function load<T>(run: () => Promise<T>, fallback: T): Promise<Loaded<T>> {
  try {
    return { data: await run(), error: null };
  } catch (error) {
    return { data: fallback, error: errMsg(error) };
  }
}

function byDate(rows: Row[], key = "created_at"): Row[] {
  return [...rows].sort((a, b) => String(b[key] ?? "").localeCompare(String(a[key] ?? "")));
}

const PENDING_PAYMENT = ["Pending", "Processing", "Awaiting Confirmation"];
const OPEN_RESERVATION = ["Pending", "Approved", ""];

export function DashboardSection() {
  const summary = useQuery({
    queryKey: ["admin-summary"],
    queryFn: async () => {
      const [profiles, events, reservations, orders, applications, members, logs, announcements] = await Promise.all([
        load(() => countRows("profiles"), 0),
        load(() => listRows("tour_events"), []),
        load(() => listRows("ticket_orders"), []),
        load(() => listRows("product_orders"), []),
        load(() => listRows("membership_applications"), []),
        load(() => countRows("memberships"), 0),
        load(() => listRows("activity_logs"), []),
        load(() => listRows("Announcement"), []),
      ]);

      const reservationRows = reservations.data as Row[];
      const orderRows = orders.data as Row[];
      const eventRows = events.data as Row[];
      const applicationRows = applications.data as Row[];

      const paidReservations = reservationRows.filter((row) => String(row.payment_status ?? "").toLowerCase() === "paid");
      const paidOrders = orderRows.filter((row) => String(row.payment_status ?? "").toLowerCase() === "paid");
      const today = new Date().toISOString().slice(0, 10);

      return {
        errors: {
          reservations: reservations.error,
          orders: orders.error,
          applications: applications.error,
          logs: logs.error,
          events: events.error,
          announcements: announcements.error,
        },
        users: profiles.data as number,
        events: eventRows,
        upcoming: eventRows.filter((row) => String(row.event_date ?? "").slice(0, 10) >= today),
        publishedEvents: eventRows.filter((row) => !/unpublished|draft/i.test(String(row.status ?? ""))),
        reservations: reservationRows,
        pendingReservations: reservationRows.filter((row) => OPEN_RESERVATION.includes(String(row.application_status ?? ""))),
        ticketsSold: reservationRows
          .filter((row) => String(row.application_status ?? "") === "Approved" || String(row.payment_status ?? "").toLowerCase() === "paid")
          .reduce((total, row) => total + Number(row.quantity ?? 0), 0),
        ticketRevenue: paidReservations.reduce((total, row) => total + Number(row.total_amount ?? 0), 0),
        pendingPayments:
          reservationRows.filter((row) => PENDING_PAYMENT.includes(String(row.payment_status ?? ""))).length +
          orderRows.filter((row) => PENDING_PAYMENT.includes(String(row.payment_status ?? ""))).length,
        orders: orderRows,
        merchRevenue: paidOrders.reduce((total, row) => total + Number(row.total_amount ?? 0), 0),
        toShip: orderRows.filter((row) => !/delivered|cancelled|refunded/i.test(String(row.status ?? "")) && String(row.payment_status ?? "").toLowerCase() === "paid").length,
        applications: applicationRows,
        pendingApplications: applicationRows.filter((row) => /pending/i.test(String(row.status ?? "Pending"))).length,
        approvedApplications: applicationRows.filter((row) => /approved/i.test(String(row.status ?? ""))).length,
        members: members.data as number,
        logs: byDate(logs.data as Row[]).slice(0, 8),
        announcements: (announcements.data as Row[]).filter((row) => /publish/i.test(String(row.Status ?? ""))).length,
      };
    },
  });

  if (summary.isLoading) {
    return (
      <div className="flex items-center gap-2 py-20 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading live figures from Supabase…
      </div>
    );
  }

  if (summary.error || !summary.data) {
    return (
      <AdminPage title="Dashboard" eyebrow="Overview">
        <Notice title="Could not load dashboard data" tone="danger">{errMsg(summary.error)}</Notice>
      </AdminPage>
    );
  }

  const s = summary.data;
  const failed = Object.entries(s.errors).filter(([, error]) => error);

  const alerts = [
    s.pendingReservations.length > 0 && { label: `${s.pendingReservations.length} reservation(s) awaiting review`, to: "/admin/reservations", tone: "warning" as const },
    s.pendingPayments > 0 && { label: `${s.pendingPayments} payment(s) need confirmation`, to: "/admin/payments", tone: "warning" as const },
    s.pendingApplications > 0 && { label: `${s.pendingApplications} membership application(s) to verify`, to: "/admin/membership", tone: "warning" as const },
    s.toShip > 0 && { label: `${s.toShip} paid order(s) awaiting fulfilment`, to: "/admin/merchandise", tone: "warning" as const },
    s.events.length === 0 && { label: "No concert events yet — add your first event", to: "/admin/events", tone: "danger" as const },
  ].filter(Boolean) as { label: string; to: string; tone: "warning" | "danger" }[];

  return (
    <AdminPage
      eyebrow="CM Entertainment"
      title="Dashboard"
      description="Live overview of ZONÉ ticket reservations, payments, merchandise and membership activity."
    >
      {failed.length > 0 && (
        <Notice title="Some datasets could not be read" tone="warning">
          {failed.map(([key, error]) => (
            <p key={key}>
              <span className="font-semibold capitalize">{key}</span>: {error}
            </p>
          ))}
        </Notice>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered users" value={s.users.toLocaleString()} hint="Supabase profiles" icon={<Users className="h-4 w-4" />} />
        <StatCard label="Total reservations" value={s.reservations.length.toLocaleString()} hint={`${s.pendingReservations.length} awaiting review`} icon={<ClipboardList className="h-4 w-4" />} tone={s.pendingReservations.length ? "warning" : "default"} />
        <StatCard label="Tickets sold" value={s.ticketsSold.toLocaleString()} hint="Approved or paid reservations" icon={<Ticket className="h-4 w-4" />} tone="success" />
        <StatCard label="Ticket sales" value={money(s.ticketRevenue)} hint="Confirmed payments only" icon={<TrendingUp className="h-4 w-4" />} tone="success" />
        <StatCard label="Pending payments" value={s.pendingPayments.toLocaleString()} hint="Tickets + merchandise" icon={<CreditCard className="h-4 w-4" />} tone={s.pendingPayments ? "warning" : "default"} />
        <StatCard label="Merchandise orders" value={s.orders.length.toLocaleString()} hint={`${money(s.merchRevenue)} confirmed`} icon={<Package className="h-4 w-4" />} />
        <StatCard label="Membership" value={s.members.toLocaleString()} hint={`${s.pendingApplications} pending · ${s.approvedApplications} approved`} icon={<BadgeCheck className="h-4 w-4" />} />
        <StatCard label="Tour events" value={s.events.length.toLocaleString()} hint={`${s.upcoming.length} upcoming · ${s.publishedEvents.length} live`} icon={<CalendarDays className="h-4 w-4" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Needs your attention" description="Derived from live reservation, payment and membership records.">
          {alerts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Nothing is waiting for you right now.</p>
          ) : (
            <ul className="space-y-2">
              {alerts.map((alert) => (
                <li key={alert.label}>
                  <a href={alert.to} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm transition hover:bg-secondary">
                    <span className="flex items-center gap-2">
                      <BellRing className={`h-4 w-4 ${alert.tone === "danger" ? "text-destructive" : "text-warning"}`} />
                      {alert.label}
                    </span>
                    <span className="text-xs text-muted-foreground">Open</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent activity" description="Administrator actions recorded in activity_logs.">
          {s.logs.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No activity recorded yet. Your changes will appear here.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {s.logs.map((log) => (
                <li key={String(log.id)} className="flex items-start justify-between gap-3 border-b border-border/60 pb-2 last:border-0">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{String(log.action ?? "update")}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {typeof log.detail === "object" && log.detail ? JSON.stringify(log.detail).slice(0, 120) : String(log.detail ?? "")}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{dateTime(log.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Upcoming concerts" description="Publishing status and ticket availability per event." actions={<a href="/admin/events" className="text-xs font-semibold uppercase tracking-wider text-primary">Manage events</a>}>
        {s.events.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No events yet. <a href="/admin/events" className="underline">Create your first concert</a>.
          </p>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-2 py-2 font-semibold">Event</th>
                  <th className="px-2 py-2 font-semibold">City</th>
                  <th className="px-2 py-2 font-semibold">Date</th>
                  <th className="px-2 py-2 font-semibold">Status</th>
                  <th className="px-2 py-2 text-right font-semibold">Reservations</th>
                </tr>
              </thead>
              <tbody>
                {s.events.slice(0, 8).map((event) => (
                  <tr key={String(event.id)} className="border-b border-border/60 last:border-0">
                    <td className="px-2 py-2.5 font-medium">{String(event.event_name ?? "Untitled event")}</td>
                    <td className="px-2 py-2.5 text-muted-foreground">{[event.city, event.country].filter(Boolean).join(", ") || "—"}</td>
                    <td className="px-2 py-2.5 text-muted-foreground">{dateTime(event.event_date)}</td>
                    <td className="px-2 py-2.5"><Pill>{String(event.status ?? "Draft")}</Pill></td>
                    <td className="px-2 py-2.5 text-right tabular-nums">{s.reservations.filter((row) => row.event_id === event.id).length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="text-[11px] text-muted-foreground">
        Figures are calculated from live Supabase records only — no sample or estimated numbers. Revenue counts reservations and orders whose payment status is Paid.
        {" "}Published announcements: {s.announcements}.{" "}
        <a href="/admin/settings" className="underline">Admin settings</a>
      </p>
    </AdminPage>
  );
}

export { attempt };
