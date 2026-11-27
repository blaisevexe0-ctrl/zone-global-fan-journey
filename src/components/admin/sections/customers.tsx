import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { money } from "@/lib/format";
import { AdminPage, Notice, Panel, Pill, TextInput } from "../ui";
import { useRows } from "./common";

export function CustomersSection() {
  const profiles = useRows("profiles", { column: "full_name", ascending: true });
  const memberships = useRows("memberships");
  const reservations = useRows("ticket_orders");
  const orders = useRows("product_orders");
  const [query, setQuery] = useState("");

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
                    <td className="px-2 py-2.5 text-right tabular-nums">{customer.orderCount} · {money(customer.orderSpend)}</td>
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
