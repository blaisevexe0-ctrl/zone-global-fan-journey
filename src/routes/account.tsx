import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  Bell,
  CalendarDays,
  Check,
  CreditCard,
  Download,
  Loader2,
  LogIn,
  MapPin,
  Package,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Ticket,
  Truck,
  UserRound,
} from "lucide-react";
import { Container, PageHeader } from "@/components/site/ui";
import { Avatar, EmailForm, PasswordForm, ProfileEditor, SignOutCard } from "@/components/account/AccountForms";
import { useAuthListener, useIsAdmin, useProfile, useUser } from "@/lib/auth";
import {
  markAllNotificationsRead,
  markNotificationRead,
  useMyMembership,
  useMyNotifications,
  useMyOrders,
  useMyReservations,
  useMySavedShows,
  type OrderGroup,
  type Reservation,
} from "@/lib/account";
import { errMsg } from "@/lib/db";
import { cn } from "@/lib/utils";
import { meta } from "@/lib/seo";

export const Route = createFileRoute("/account")({
  head: () => meta("My account", "Your ZONÉ profile, tickets, orders, membership and fanclub."),
  validateSearch: (search: Record<string, unknown>): { tab?: string } => ({
    ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
  }),
  component: AccountPage,
});

const TABS = [
  { id: "profile", label: "My Profile", icon: UserRound },
  { id: "orders", label: "My Orders", icon: ShoppingBag },
  { id: "history", label: "Order History", icon: Receipt },
  { id: "tracking", label: "Order Tracking", icon: Truck },
  { id: "reservations", label: "My Reservations", icon: CalendarDays },
  { id: "tickets", label: "My Tickets", icon: Ticket },
  { id: "membership", label: "My Membership", icon: BadgeCheck },
  { id: "fanclub", label: "Official Fanclub", icon: Star },
  { id: "digital", label: "Digital Merchandise", icon: Download },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "settings", label: "Account Settings", icon: Settings },
] as const;

type TabId = (typeof TABS)[number]["id"];

const CURRENCY = (code?: string | null) => {
  try {
    return new Intl.NumberFormat("en-PH", { style: "currency", currency: code || "PHP", maximumFractionDigits: 2 });
  } catch {
    return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
  }
};

function fmtMoney(value: number, code?: string | null) {
  return CURRENCY(code).format(Number.isFinite(value) ? value : 0);
}

function fmtDate(value?: string | null, withTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  }).format(date);
}

const TONES: Record<string, string> = {
  paid: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  approved: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  confirmed: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  successful: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  active: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  shipped: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  processing: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  delivered: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  completed: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  unpaid: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  "awaiting payment": "border-amber-500/40 bg-amber-500/10 text-amber-300",
  review: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  rejected: "border-red-500/40 bg-red-500/10 text-red-300",
  cancelled: "border-red-500/40 bg-red-500/10 text-red-300",
  canceled: "border-red-500/40 bg-red-500/10 text-red-300",
  failed: "border-red-500/40 bg-red-500/10 text-red-300",
  expired: "border-red-500/40 bg-red-500/10 text-red-300",
};

function Pill({ children }: { children: React.ReactNode }) {
  const key = String(children ?? "").toLowerCase();
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider", TONES[key] ?? "border-border bg-secondary text-muted-foreground")}>
      {children}
    </span>
  );
}

function Panel({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card/40 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-sm font-bold uppercase tracking-widest">{title}</h2>
          {subtitle ? <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Blank({ icon, title, body, cta }: { icon: React.ReactNode; title: string; body: string; cta?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-border p-6 text-center">
      <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-muted-foreground">{icon}</span>
      <p className="mt-3 font-display text-sm font-bold uppercase tracking-widest">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">{body}</p>
      {cta ? <div className="mt-4 flex justify-center">{cta}</div> : null}
    </div>
  );
}

function LoadingRows({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" /> {label}
    </p>
  );
}

function ErrorRows({ error, hint }: { error: unknown; hint: string }) {
  return (
    <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
      <p className="font-semibold">These records could not be loaded.</p>
      <p className="mt-1 opacity-90">{errMsg(error)}</p>
      <p className="mt-1 opacity-80">{hint}</p>
    </div>
  );
}

function AccountPage() {
  useAuthListener();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const user = useUser();
  const admin = useIsAdmin();
  const profile = useProfile();

  const activeTab: TabId = (TABS.find((tab) => tab.id === search.tab)?.id ?? "profile") as TabId;
  const setTab = (id: TabId) => navigate({ to: "/account", search: { tab: id }, replace: true });

  if (user.isLoading) {
    return (
      <Container className="py-20">
        <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading your account…
        </p>
      </Container>
    );
  }

  if (!user.data) {
    return (
      <>
        <PageHeader eyebrow="My account" title="Sign in to your account" subtitle="Tickets, orders, membership and fanclub access in one place." />
        <Container className="max-w-lg">
          <div className="rounded-xl border border-border bg-card/50 p-6 text-center">
            <UserRound className="mx-auto h-8 w-8 text-primary" />
            <p className="mt-3 text-sm text-muted-foreground">
              You are not signed in on this device. Sign in to see your reservations, orders and membership, or create a
              new ZONÉ account.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link to="/auth" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">
                <LogIn className="h-3.5 w-3.5" /> Sign in
              </Link>
              <Link to="/auth" search={{ mode: "up" }} className="rounded-lg border border-border px-4 py-2.5 text-[11px] font-semibold uppercase tracking-widest">
                Create account
              </Link>
            </div>
          </div>
        </Container>
      </>
    );
  }

  const email = user.data.email ?? "";
  const displayName = String(profile.data?.full_name ?? "") || email.split("@")[0] || "ZONÉ fan";

  return (
    <>
      <PageHeader eyebrow="My account" title={displayName} subtitle="Your ZONÉ profile, tickets, orders and membership." />
      <Container className="pb-16">
        {admin.data ? (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4">
            <p className="flex items-center gap-2 text-xs">
              <ShieldCheck className="h-4 w-4 text-primary" /> Signed in as an administrator. Your customer records are
              separate from the control room.
            </p>
            <Link to="/admin" className="rounded-lg bg-primary px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-primary-foreground">
              Admin dashboard
            </Link>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-20 lg:self-start">
            <div className="mb-3 flex items-center gap-3 rounded-xl border border-border bg-card/40 p-3">
              <Avatar name={profile.data?.full_name as string | undefined} email={email} url={profile.data?.avatar_url as string | undefined} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{displayName}</p>
                <p className="truncate text-[11px] text-muted-foreground">{email}</p>
              </div>
            </div>
            <nav className="-mx-1 flex gap-1 overflow-x-auto pb-1 lg:mx-0 lg:flex-col lg:overflow-visible" aria-label="Account sections">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTab(tab.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider transition lg:w-full",
                      active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="whitespace-nowrap">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <div className="min-w-0 space-y-5">
            {activeTab === "profile" && <ProfileTab userId={user.data.id} email={email} createdAt={user.data.created_at} />}
            {activeTab === "orders" && <OrdersTab userId={user.data.id} />}
            {activeTab === "history" && <HistoryTab userId={user.data.id} />}
            {activeTab === "tracking" && <TrackingTab userId={user.data.id} />}
            {activeTab === "reservations" && <ReservationsTab userId={user.data.id} email={email} />}
            {activeTab === "tickets" && <TicketsTab userId={user.data.id} email={email} />}
            {activeTab === "membership" && <MembershipTab userId={user.data.id} />}
            {activeTab === "fanclub" && <FanclubTab userId={user.data.id} />}
            {activeTab === "digital" && <DigitalTab userId={user.data.id} />}
            {activeTab === "notifications" && <NotificationsTab userId={user.data.id} />}
            {activeTab === "settings" && (
              <div className="space-y-5">
                <EmailForm currentEmail={email} />
                <PasswordForm />
                <SignOutCard />
              </div>
            )}
          </div>
        </div>
      </Container>
    </>
  );
}

function ProfileTab({ userId, email, createdAt }: { userId: string; email: string; createdAt?: string }) {
  const profile = useProfile();
  const admin = useIsAdmin();
  return (
    <div className="space-y-5">
      <ProfileEditor userId={userId} email={email} />
      <Panel title="Account summary" subtitle="Details held on your ZONÉ account.">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[11px] uppercase tracking-widest text-muted-foreground">Account type</dt>
            <dd className="mt-0.5">{admin.data ? "Administrator" : "Customer"}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-widest text-muted-foreground">Member since</dt>
            <dd className="mt-0.5">{fmtDate(createdAt)}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-widest text-muted-foreground">Username</dt>
            <dd className="mt-0.5">{(profile.data?.username as string | undefined) || "Not set"}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-widest text-muted-foreground">Email verification</dt>
            <dd className="mt-0.5">Verified email required at registration</dd>
          </div>
        </dl>
      </Panel>
    </div>
  );
}

function OrderCard({ order }: { order: OrderGroup }) {
  return (
    <article className="rounded-lg border border-border bg-background/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs text-muted-foreground">{order.ref}</p>
          <p className="text-[11px] text-muted-foreground">{fmtDate(order.createdAt, true)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Pill>{order.status}</Pill>
          <Pill>{order.paymentStatus}</Pill>
        </div>
      </div>
      <ul className="mt-3 divide-y divide-border/60">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-2">
            {item.image ? (
              <img src={item.image} alt="" className="h-11 w-11 rounded-md border border-border object-cover" />
            ) : (
              <span className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-secondary">
                <Package className="h-4 w-4 text-muted-foreground" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{item.name}</p>
              <p className="text-[11px] text-muted-foreground">
                {item.variant ? `${item.variant} · ` : ""}Qty {item.quantity} · {fmtMoney(item.unitPrice)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs">
        <span className="text-muted-foreground">
          {order.paymentMethod ? `Paid via ${order.paymentMethod}` : "Payment method not set"}
          {order.paymentReference ? ` · Ref ${order.paymentReference}` : ""}
        </span>
        <span className="font-semibold">{fmtMoney(order.total)}</span>
      </div>
    </article>
  );
}

function OrdersTab({ userId }: { userId: string }) {
  const orders = useMyOrders(userId);
  if (orders.isLoading) return <LoadingRows label="Loading your orders…" />;
  if (orders.error) return <ErrorRows error={orders.error} hint="Merchandise order policies on your Supabase project must allow reading your own orders." />;
  const rows = orders.data ?? [];
  return (
    <Panel title="My orders" subtitle="Every merchandise order placed with this account.">
      {rows.length === 0 ? (
        <Blank
          icon={<ShoppingBag className="h-4 w-4" />}
          title="No orders yet"
          body="Official ZONÉ merchandise you order while signed in appears here with its live status."
          cta={<Link to="/shop" className="rounded-lg bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">Visit the shop</Link>}
        />
      ) : (
        <div className="space-y-3">
          {rows.map((order) => (
            <OrderCard key={order.ref} order={order} />
          ))}
        </div>
      )}
    </Panel>
  );
}

function HistoryTab({ userId }: { userId: string }) {
  const orders = useMyOrders(userId);
  if (orders.isLoading) return <LoadingRows label="Loading order history…" />;
  if (orders.error) return <ErrorRows error={orders.error} hint="Order history needs the own-record read policy on product_orders." />;
  const rows = orders.data ?? [];
  return (
    <Panel title="Order history" subtitle="All orders with their current state, newest first.">
      {rows.length === 0 ? (
        <Blank icon={<Receipt className="h-4 w-4" />} title="Nothing to show yet" body="Your past orders will be listed here once you place one." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead className="text-[10px] uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="py-2">Reference</th>
                <th className="py-2">Date</th>
                <th className="py-2">Items</th>
                <th className="py-2">Status</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((order) => (
                <tr key={order.ref}>
                  <td className="py-2 font-mono">{order.ref}</td>
                  <td className="py-2">{fmtDate(order.createdAt)}</td>
                  <td className="py-2">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</td>
                  <td className="py-2"><Pill>{order.status}</Pill></td>
                  <td className="py-2 text-right">{fmtMoney(order.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function TrackingTab({ userId }: { userId: string }) {
  const orders = useMyOrders(userId);
  if (orders.isLoading) return <LoadingRows label="Loading shipment tracking…" />;
  if (orders.error) return <ErrorRows error={orders.error} hint="Tracking needs the own-record read policy on product_orders." />;
  const rows = (orders.data ?? []).filter((order) => !order.hasDigital);
  return (
    <Panel title="Order tracking" subtitle="Physical shipments and their courier references.">
      {rows.length === 0 ? (
        <Blank icon={<Truck className="h-4 w-4" />} title="No shipments" body="Physical orders appear here once an order is placed." />
      ) : (
        <div className="space-y-3">
          {rows.map((order) => {
            const address = [order.shipping["address"], order.shipping["city"], order.shipping["country"]]
              .filter((part) => typeof part === "string" && part.trim().length > 0)
              .join(", ");
            return (
              <article key={order.ref} className="rounded-lg border border-border bg-background/40 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono">{order.ref}</span>
                  <Pill>{order.status}</Pill>
                </div>
                <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div>
                    <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Courier reference</dt>
                    <dd className="mt-0.5">{order.trackingNumber || "Assigned once the parcel ships"}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Delivery address</dt>
                    <dd className="mt-0.5">{address || "Not provided"}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Payment</dt>
                    <dd className="mt-0.5">{order.paymentStatus}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Placed</dt>
                    <dd className="mt-0.5">{fmtDate(order.createdAt, true)}</dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function ReservationCard({ reservation }: { reservation: Reservation }) {
  const event = reservation.event;
  const type = reservation.ticketType;
  return (
    <article className="rounded-lg border border-border bg-background/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-display text-sm font-bold uppercase tracking-wide">
            {String(event?.["city"] ?? "ZONÉ World Tour")}
            {event?.["country"] ? ` · ${String(event["country"])}` : ""}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {event?.["venue"] ? `${String(event["venue"])} · ` : ""}
            {fmtDate(event?.["event_date"] as string | undefined, true)}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Pill>{String(reservation.row["application_status"] ?? "Pending")}</Pill>
          <Pill>{String(reservation.row["payment_status"] ?? "Pending")}</Pill>
        </div>
      </div>
      <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Reference</dt>
          <dd className="mt-0.5 font-mono">{String(reservation.row["ticket_code"] ?? "—")}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Category</dt>
          <dd className="mt-0.5">{type?.["name"] ? String(type["name"]) : "—"}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Quantity · Total</dt>
          <dd className="mt-0.5">
            {String(reservation.row["quantity"] ?? 1)} · {fmtMoney(Number(reservation.row["total_amount"] ?? 0))}
          </dd>
        </div>
      </dl>
      {reservation.row["payment_reference"] ? (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Payment ref {String(reservation.row["payment_reference"])}
          {reservation.row["payment_method"] ? ` · ${String(reservation.row["payment_method"])}` : ""}
        </p>
      ) : null}
      {event?.["slug"] || event?.["id"] ? (
        <Link
          to="/tour/$eventId"
          params={{ eventId: String(event["slug"] ?? event["id"]) }}
          className="mt-3 inline-block text-[10px] font-semibold uppercase tracking-widest text-primary hover:underline"
        >
          View concert page
        </Link>
      ) : null}
    </article>
  );
}

function ReservationsTab({ userId, email }: { userId: string; email: string }) {
  const reservations = useMyReservations(userId, email);
  if (reservations.isLoading) return <LoadingRows label="Loading your reservations…" />;
  if (reservations.error)
    return <ErrorRows error={reservations.error} hint="Reservation visibility needs the own-record read policy on ticket_orders (matched by account or email)." />;
  const rows = reservations.data ?? [];
  return (
    <Panel title="My reservations" subtitle="Concert reservations made with this account or email address.">
      {rows.length === 0 ? (
        <Blank
          icon={<CalendarDays className="h-4 w-4" />}
          title="No reservations yet"
          body="Reserve seats for any published World Tour stop and the reservation appears here with its reference number."
          cta={<Link to="/world-tour" className="rounded-lg bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">Browse the world tour</Link>}
        />
      ) : (
        <div className="space-y-3">
          {rows.map((reservation) => (
            <ReservationCard key={String(reservation.row["id"])} reservation={reservation} />
          ))}
        </div>
      )}
    </Panel>
  );
}

function TicketsTab({ userId, email }: { userId: string; email: string }) {
  const reservations = useMyReservations(userId, email);
  if (reservations.isLoading) return <LoadingRows label="Loading your ticket wallet…" />;
  if (reservations.error) return <ErrorRows error={reservations.error} hint="Tickets are read from your own ticket_orders rows." />;
  const tickets = (reservations.data ?? []).filter((reservation) => {
    const status = String(reservation.row["application_status"] ?? "").toLowerCase();
    return status === "approved" || status === "confirmed" || status === "completed";
  });
  return (
    <Panel title="My tickets" subtitle="Approved reservations with the code to present at the gate.">
      {tickets.length === 0 ? (
        <Blank
          icon={<Ticket className="h-4 w-4" />}
          title="No issued tickets yet"
          body="Tickets appear here as soon as CM Entertainment approves your reservation."
        />
      ) : (
        <div className="space-y-3">
          {tickets.map((reservation) => (
            <article key={String(reservation.row["id"])} className="rounded-lg border border-primary/40 bg-primary/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-bold uppercase tracking-wide">
                    {String(reservation.event?.["city"] ?? "ZONÉ World Tour")}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {String(reservation.event?.["venue"] ?? "")} · {fmtDate(reservation.event?.["event_date"] as string | undefined, true)}
                  </p>
                </div>
                <Pill>{String(reservation.row["application_status"] ?? "")}</Pill>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background/60 px-3 py-2">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Ticket code</p>
                  <p className="font-mono text-base font-bold tracking-widest">{String(reservation.row["ticket_code"] ?? "—")}</p>
                </div>
                <div className="text-right text-[11px] text-muted-foreground">
                  <p>{reservation.ticketType?.["name"] ? String(reservation.ticketType["name"]) : "Ticket"}</p>
                  <p>Qty {String(reservation.row["quantity"] ?? 1)}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </Panel>
  );
}

function MembershipTab({ userId }: { userId: string }) {
  const data = useMyMembership(userId);
  if (data.isLoading) return <LoadingRows label="Loading your membership…" />;
  if (data.error) return <ErrorRows error={data.error} hint="Membership data needs own-record read policies on memberships and membership_applications." />;
  const membership = data.data?.membership ?? null;
  const applications = data.data?.applications ?? [];
  return (
    <div className="space-y-5">
      <Panel title="My membership" subtitle="Your official ZONÉ membership status.">
        {membership ? (
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Tier</dt>
              <dd className="mt-0.5 font-display text-lg font-bold uppercase">{String(membership["tier"] ?? "Member")}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Member code</dt>
              <dd className="mt-0.5 font-mono">{String(membership["code"] ?? "—")}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Valid until</dt>
              <dd className="mt-0.5">{membership["expires_at"] ? fmtDate(String(membership["expires_at"])) : "No expiry"}</dd>
            </div>
          </dl>
        ) : (
          <Blank
            icon={<BadgeCheck className="h-4 w-4" />}
            title="No active membership"
            body="Join the official ZONÉ fanclub to unlock member presales and digital merchandise."
            cta={<Link to="/membership" className="rounded-lg bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">Become a member</Link>}
          />
        )}
      </Panel>

      <Panel title="Membership applications" subtitle="Every application submitted from this account.">
        {applications.length === 0 ? (
          <p className="text-xs text-muted-foreground">No applications submitted yet.</p>
        ) : (
          <ul className="divide-y divide-border/60 text-xs">
            {applications.map(({ row, plan }) => (
              <li key={String(row["id"])} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="text-sm">{plan?.["name"] ? String(plan["name"]) : String(row["plan"] ?? "Membership")}</p>
                  <p className="text-[11px] text-muted-foreground">{fmtDate(row["created_at"] as string | undefined, true)}</p>
                </div>
                <Pill>{String(row["status"] ?? "Pending")}</Pill>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function FanclubTab({ userId }: { userId: string }) {
  const membership = useMyMembership(userId);
  const saved = useMySavedShows(userId);
  const perks = (membership.data?.applications ?? [])
    .map(({ plan }) => (plan?.["benefits"] ? String(plan["benefits"]) : ""))
    .filter((value) => value.length > 0);

  return (
    <div className="space-y-5">
      <Panel title="Official fanclub" subtitle="Member status, presale access and your saved shows.">
        <div className="flex flex-wrap items-center gap-3">
          <Pill>{membership.data?.membership ? `${String(membership.data.membership["tier"])} member` : "Not a member yet"}</Pill>
          {membership.data?.membership?.["code"] ? (
            <span className="font-mono text-xs text-muted-foreground">{String(membership.data.membership["code"])}</span>
          ) : null}
          <Link to="/fanclub" className="text-[10px] font-semibold uppercase tracking-widest text-primary hover:underline">
            Open fanclub page
          </Link>
        </div>
        {perks.length > 0 ? (
          <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
            {perks.map((perk, index) => (
              <li key={index} className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> {perk}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-xs text-muted-foreground">
            Membership benefits are published on the membership page. Member presale access unlocks once a membership is
            verified by CM Entertainment.
          </p>
        )}
      </Panel>

      <Panel title="Saved shows" subtitle="Stops you saved while browsing the world tour.">
        {saved.isLoading ? (
          <LoadingRows label="Loading saved shows…" />
        ) : saved.error ? (
          <ErrorRows error={saved.error} hint="Saved shows need the own-record read policy on saved_events." />
        ) : (saved.data ?? []).length === 0 ? (
          <p className="text-xs text-muted-foreground">You have not saved any shows yet.</p>
        ) : (
          <ul className="divide-y divide-border/60 text-xs">
            {(saved.data ?? []).map((event) => (
              <li key={String(event["id"])} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="text-sm">
                    {String(event["city"] ?? "")}
                    {event["country"] ? ` · ${String(event["country"])}` : ""}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{fmtDate(event["event_date"] as string | undefined, true)}</p>
                </div>
                <Link
                  to="/tour/$eventId"
                  params={{ eventId: String(event["slug"] ?? event["id"]) }}
                  className="text-[10px] font-semibold uppercase tracking-widest text-primary hover:underline"
                >
                  View
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function DigitalTab({ userId }: { userId: string }) {
  const orders = useMyOrders(userId);
  if (orders.isLoading) return <LoadingRows label="Loading digital merchandise…" />;
  if (orders.error) return <ErrorRows error={orders.error} hint="Digital items come from your own product_orders rows." />;
  const digital = (orders.data ?? []).flatMap((order) =>
    order.items
      .filter((item) => (item.category ?? "").toLowerCase().includes("digital"))
      .map((item) => ({ item, order })),
  );
  return (
    <Panel title="Digital merchandise" subtitle="Downloads and member-only digital goods in your account.">
      {digital.length === 0 ? (
        <Blank
          icon={<Download className="h-4 w-4" />}
          title="No digital items yet"
          body="Digital merchandise you order is listed here. Files are released once the payment is confirmed."
          cta={<Link to="/shop" className="rounded-lg bg-primary px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">Browse the shop</Link>}
        />
      ) : (
        <ul className="divide-y divide-border/60 text-xs">
          {digital.map(({ item, order }) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <p className="text-sm">{item.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {order.ref} · {fmtDate(order.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Pill>{order.paymentStatus}</Pill>
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  {String(order.paymentStatus).toLowerCase() === "paid" || String(order.paymentStatus).toLowerCase() === "successful"
                    ? "Delivered by email"
                    : "Awaiting payment"}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function NotificationsTab({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const notifications = useMyNotifications(userId);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function markOne(id: string, isRead: boolean) {
    setBusyId(id);
    setError(null);
    try {
      await markNotificationRead(id, isRead);
      await qc.invalidateQueries({ queryKey: ["my-notifications", userId] });
    } catch (markError) {
      setError(errMsg(markError));
    } finally {
      setBusyId(null);
    }
  }

  async function markAll() {
    setBusyId("all");
    setError(null);
    try {
      await markAllNotificationsRead(userId);
      await qc.invalidateQueries({ queryKey: ["my-notifications", userId] });
    } catch (markError) {
      setError(errMsg(markError));
    } finally {
      setBusyId(null);
    }
  }

  const rows = notifications.data ?? [];
  const unread = rows.filter((row) => !row["is_read"]).length;

  return (
    <Panel
      title="Notifications"
      subtitle={rows.length ? `${unread} unread of ${rows.length}` : "Account and order updates."}
      action={
        rows.length > 0 ? (
          <button type="button" onClick={markAll} disabled={busyId !== null || unread === 0} className="rounded-lg border border-border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest disabled:opacity-50">
            {busyId === "all" ? "Marking…" : "Mark all read"}
          </button>
        ) : null
      }
    >
      {notifications.isLoading ? (
        <LoadingRows label="Loading notifications…" />
      ) : notifications.error ? (
        <ErrorRows error={notifications.error} hint="Notifications need the own-record read policy on notifications." />
      ) : rows.length === 0 ? (
        <Blank icon={<Bell className="h-4 w-4" />} title="No notifications" body="Order, reservation and membership updates will appear here." />
      ) : (
        <ul className="divide-y divide-border/60">
          {rows.map((row) => {
            const id = String(row["id"]);
            const read = Boolean(row["is_read"]);
            return (
              <li key={id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm">
                    {!read ? <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden /> : null}
                    {String(row["title"] ?? "Update")}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{String(row["message"] ?? "")}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                    {String(row["category"] ?? "general")} · {fmtDate(row["created_at"] as string | undefined, true)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => markOne(id, !read)}
                  disabled={busyId !== null}
                  className="rounded-md border border-border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest disabled:opacity-50"
                >
                  {busyId === id ? "Saving…" : read ? "Mark unread" : "Mark read"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {error ? <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">{error}</p> : null}
    </Panel>
  );
}

function PaymentNotice() {
  return (
    <p className="flex items-start gap-2 rounded-lg border border-border bg-secondary/40 p-3 text-[11px] text-muted-foreground">
      <CreditCard className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
      Payments are confirmed by CM Entertainment after the reference is verified. Your status updates here automatically.
    </p>
  );
}

function MapPinRow({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <MapPin className="h-3 w-3" /> {children}
    </p>
  );
}

export { PaymentNotice, MapPinRow };
