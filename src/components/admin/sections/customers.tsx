import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { dateTime, money } from "@/lib/format";
import type { Row } from "@/lib/admin";
import { AdminPage, Button, Modal, Notice, Panel, Pill, TextInput } from "../ui";
import { useRows } from "./common";

export function CustomersSection() {
  const profiles = useRows("profiles", { column: "full_name", ascending: true });
  const memberships = useRows("memberships");
  const reservations = useRows("ticket_orders");
  const orders = useRows("product_orders");
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<null | { name: string; email: string; orders: Row[]; tickets: Row[] }>(null);

  const profileRows = profiles.data ?? [];
  const membershipRows = memberships.data ?? [];
  const reservationRows = reservations.data ?? [];
  const orderRows = orders.data ?? [];

  const customers = useMemo(() => {
    const emailByUser = new Map<string, string>();
    for (const row of reservationRows) {
      if (row.user_id && row.customer_email) emailByUser.set(String(row.user_id), String(row.customer_email));
    }

    return profileRows.map((profile) => {
      const id = String(profile.id);
      const mine = reservationRows.filter((row) => row.user_id === id);
      const myOrders = orderRows.filter((row) => row.user_id === id);
      const membership = membershipRows.find((row) => row.user_id === id);
      return {
        id,
        name: String(profile.full_name ?? profile.username ?? "Unnamed customer"),
        username: String(profile.username ?? ""),
        email: emailByUser.get(id) ?? "",
        avatar: profile.avatar_url ? String(profile.avatar_url) : "",
        role: String(profile.role ?? "customer"),
        tier: membership ? String(membership.tier ?? "Member") : "Not a member",
        memberCode: membership ? String(membership.code ?? "") : "",
        reservations: mine.length,
        reservationRows: mine,
        orderRows: myOrders,
        tickets: mine.reduce((total, row) => total + Number(row.quantity ?? 0), 0),
        ticketSpend: mine.filter((row) => String(row.payment_status ?? "").toLowerCase() === "paid").reduce((total, row) => total + Number(row.total_amount ?? 0), 0),
        orderCount: myOrders.length,
        orderSpend: myOrders.filter((row) => String(row.payment_status ?? "").toLowerCase() === "paid").reduce((total, row) => total + Number(row.total_amount ?? 0), 0),
      };
    });
  }, [profileRows, membershipRows, reservationRows, orderRows]);

  const filtered = customers.filter((customer) =>
    !query.trim()
      ? true
      : [customer.name, customer.email, customer.username, customer.tier, customer.role, customer.memberCode]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
  );

  return (
    <AdminPage
      eyebrow="Community"
      title="Customer Management"
      description="Registered fans with their membership, reservation and order history. Profiles are created by customers at sign-up."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Panel title="Registered users">
          <p className="flex items-center gap-2 font-display text-2xl"><Users className="h-5 w-5 text-muted-foreground" />{profileRows.length}</p>
        </Panel>
        <Panel title="Members">
          <p className="font-display text-2xl">{customers.filter((customer) => customer.tier !== "Not a member").length}</p>
        </Panel>
        <Panel title="Customers with reservations">
          <p className="font-display text-2xl">{customers.filter((customer) => customer.reservations > 0).length}</p>
        </Panel>
      </div>

      <Notice title="Read-only customer records" tone="info">
        Customer profiles and login credentials belong to the customer. Review verification, membership and order status from Membership Management, Reservations and Merchandise.
      </Notice>

      <Panel
        title="All customers"
        description={`${filtered.length} of ${customers.length} shown`}
        actions={
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <TextInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, tier…" className="w-56 pl-8" />
          </div>
        }
      >
        {profiles.isLoading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Loading customers…</p>
        ) : filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{query ? "No customer matches this search." : "No registered customers yet."}</p>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-2 py-2 font-semibold">Customer</th>
                  <th className="px-2 py-2 font-semibold">Email</th>
                  <th className="px-2 py-2 font-semibold">Membership</th>
                  <th className="px-2 py-2 text-right font-semibold">Reservations</th>
                  <th className="px-2 py-2 text-right font-semibold">Tickets</th>
                  <th className="px-2 py-2 text-right font-semibold">Ticket spend</th>
                  <th className="px-2 py-2 text-right font-semibold">Orders</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => (
                  <tr key={customer.id} className="border-b border-border/60 last:border-0">
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-2">
                        {customer.avatar ? (
                          <img src={customer.avatar} alt="" className="h-7 w-7 rounded-full object-cover" />
                        ) : (
                          <span className="grid h-7 w-7 place-items-center rounded-full bg-secondary text-[11px] font-semibold">
                            {customer.name.slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <p className="font-medium">{customer.name}</p>
                          <p className="text-xs text-muted-foreground">{customer.username || customer.role}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-muted-foreground">{customer.email || "—"}</td>
                    <td className="px-2 py-2.5">
                      <Pill tone={customer.tier === "Not a member" ? "neutral" : "success"}>{customer.tier}</Pill>
                      {customer.memberCode && <span className="ml-1 font-mono text-[11px] text-muted-foreground">{customer.memberCode}</span>}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-nums">{customer.reservations}</td>
                    <td className="px-2 py-2.5 text-right tabular-nums">{customer.tickets}</td>
                    <td className="px-2 py-2.5 text-right tabular-nums">{money(customer.ticketSpend)}</td>
                    <td className="px-2 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setHistory({ name: customer.name, email: customer.email, orders: customer.orderRows, tickets: customer.reservationRows })}
                        className="rounded-md border border-border px-2 py-1 text-xs font-semibold tabular-nums hover:bg-secondary"
                        title="View purchase history"
                      >
                        {customer.orderCount} · {money(customer.orderSpend)}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {history && (
        <Modal
          open
          title="Purchase history"
          description={`${history.name}${history.email ? ` · ${history.email}` : ""}`}
          onClose={() => setHistory(null)}
        >
          <div className="space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Shop orders</p>
              {history.orders.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">This customer has not placed a shop order.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {history.orders.map((order) => (
                    <li key={String(order.id)} className="rounded-lg border border-border px-3 py-2 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold">{String(order.order_ref ?? "—")}</span>
                        <span className="tabular-nums font-semibold">{money(Number(order.total_amount ?? 0))}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <Pill>{String(order.status ?? "No status")}</Pill>
                        <span>Payment: {String(order.payment_status ?? "—")}</span>
                        <span>{dateTime(order.created_at)}</span>
                        {order.tracking_number ? <span className="font-mono">Tracking {String(order.tracking_number)}</span> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Event reservations</p>
              {history.tickets.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">No event reservations on record.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {history.tickets.map((ticket) => (
                    <li key={String(ticket.id)} className="rounded-lg border border-border px-3 py-2 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold">{String(ticket.reference ?? ticket.id)}</span>
                        <span className="tabular-nums font-semibold">{money(Number(ticket.total_amount ?? 0))}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <Pill>{String(ticket.status ?? "No status")}</Pill>
                        <span>Payment: {String(ticket.payment_status ?? "—")}</span>
                        <span>{ticket.quantity ?? 0} ticket(s)</span>
                        <span>{dateTime(ticket.created_at)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setHistory(null)}>Close</Button>
            </div>
          </div>
        </Modal>
      )}
    </AdminPage>
  );
}
