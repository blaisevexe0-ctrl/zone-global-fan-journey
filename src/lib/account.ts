import { useQuery } from "@tanstack/react-query";
import { sb } from "./db";
import { q, type Row } from "./queries";

export type OrderItem = {
  id: string;
  name: string;
  image: string | null;
  category: string | null;
  quantity: number;
  unitPrice: number;
  variant: string | null;
};

export type OrderGroup = {
  ref: string;
  createdAt: string | null;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  paymentReference: string | null;
  trackingNumber: string | null;
  total: number;
  shipping: Row;
  items: OrderItem[];
  hasDigital: boolean;
};

export type Reservation = {
  row: Row;
  event: Row | null;
  ticketType: Row | null;
};

function uniqueIds(values: unknown[]): string[] {
  return [...new Set(values.map((value) => String(value ?? "")).filter((value) => value.length > 0))];
}

/** Groups the signed-in customer's merchandise order lines into orders. */
export function useMyOrders(userId?: string | null) {
  return useQuery({
    queryKey: ["my-orders", userId],
    enabled: !!userId,
    queryFn: async (): Promise<OrderGroup[]> => {
      const rows = await q<Row[]>(
        sb.from("product_orders").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      );
      if (rows.length === 0) return [];

      const productIds = uniqueIds(rows.map((row) => row["product_id"]));
      const products = productIds.length
        ? await q<Row[]>(sb.from("products").select("id,name,image_url,category").in("id", productIds))
        : [];
      const byId = new Map(products.map((product) => [String(product["id"]), product]));

      const groups = new Map<string, OrderGroup>();
      for (const row of rows) {
        const ref = String(row["order_ref"] ?? row["id"]);
        const product = byId.get(String(row["product_id"] ?? ""));
        const category = product?.["category"] ? String(product["category"]) : null;
        const existing = groups.get(ref);
        const group: OrderGroup =
          existing ??
          {
            ref,
            createdAt: (row["created_at"] as string | null) ?? null,
            status: String(row["status"] ?? "Awaiting Payment"),
            paymentStatus: String(row["payment_status"] ?? "Unpaid"),
            paymentMethod: (row["payment_method"] as string | null) ?? null,
            paymentReference: (row["payment_reference"] as string | null) ?? null,
            trackingNumber: (row["tracking_number"] as string | null) ?? null,
            total: 0,
            shipping: ((row["shipping"] ?? {}) as Row) ?? {},
            items: [],
            hasDigital: false,
          };
        group.total += Number(row["total_amount"] ?? 0);
        if (!group.paymentMethod && row["payment_method"]) group.paymentMethod = String(row["payment_method"]);
        if (!group.paymentReference && row["payment_reference"]) group.paymentReference = String(row["payment_reference"]);
        if (!group.trackingNumber && row["tracking_number"]) group.trackingNumber = String(row["tracking_number"]);
        if (category && category.toLowerCase().includes("digital")) group.hasDigital = true;
        group.items.push({
          id: String(row["id"]),
          name: product?.["name"] ? String(product["name"]) : "Official merchandise",
          image: product?.["image_url"] ? String(product["image_url"]) : null,
          category,
          quantity: Number(row["quantity"] ?? 1),
          unitPrice: Number(row["unit_price"] ?? row["total_amount"] ?? 0),
          variant: row["variant"] ? String(row["variant"]) : null,
        });
        groups.set(ref, group);
      }
      return [...groups.values()];
    },
  });
}

/** Ticket reservations are matched to the account by user id and by the account email. */
export function useMyReservations(userId?: string | null, email?: string | null) {
  return useQuery({
    queryKey: ["my-reservations", userId, email],
    enabled: !!userId && !!email,
    queryFn: async (): Promise<Reservation[]> => {
      const filter = `user_id.eq.${userId},customer_email.ilike.${String(email).toLowerCase()}`;
      const rows = await q<Row[]>(
        sb.from("ticket_orders").select("*").or(filter).order("created_at", { ascending: false }),
      );
      if (rows.length === 0) return [];

      const eventIds = uniqueIds(rows.map((row) => row["event_id"]));
      const typeIds = uniqueIds(rows.map((row) => row["ticket_type_id"]));
      const events = eventIds.length
        ? await q<Row[]>(sb.from("tour_events").select("id,city,country,venue,event_date,slug,event_name").in("id", eventIds))
        : [];
      const types = typeIds.length
        ? await q<Row[]>(sb.from("ticket_types").select("id,name,price,currency").in("id", typeIds))
        : [];
      const eventById = new Map(events.map((event) => [String(event["id"]), event]));
      const typeById = new Map(types.map((type) => [String(type["id"]), type]));

      return rows.map((row) => ({
        row,
        event: eventById.get(String(row["event_id"] ?? "")) ?? null,
        ticketType: typeById.get(String(row["ticket_type_id"] ?? "")) ?? null,
      }));
    },
  });
}

export function useMyMembership(userId?: string | null) {
  return useQuery({
    queryKey: ["my-membership", userId],
    enabled: !!userId,
    queryFn: async () => {
      const membershipRows = await q<Row[]>(sb.from("memberships").select("*").eq("user_id", userId).limit(1));
      const applications = await q<Row[]>(
        sb.from("membership_applications").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      );
      const planIds = uniqueIds(applications.map((application) => application["plan_id"]));
      const plans = planIds.length
        ? await q<Row[]>(sb.from("membership_plans").select("id,name,benefits,duration_days").in("id", planIds))
        : [];
      const planById = new Map(plans.map((plan) => [String(plan["id"]), plan]));
      return {
        membership: membershipRows[0] ?? null,
        applications: applications.map((application) => ({
          row: application,
          plan: planById.get(String(application["plan_id"] ?? "")) ?? null,
        })),
      };
    },
  });
}

export function useMyNotifications(userId?: string | null) {
  return useQuery({
    queryKey: ["my-notifications", userId],
    enabled: !!userId,
    queryFn: () =>
      q<Row[]>(sb.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(50)),
  });
}

export async function markNotificationRead(id: string, isRead = true) {
  const { error } = await sb.from("notifications").update({ is_read: isRead }).eq("id", id);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId: string) {
  const { error } = await sb.from("notifications").update({ is_read: true }).eq("user_id", userId).eq("is_read", false);
  if (error) throw error;
}

export function useMySavedShows(userId?: string | null) {
  return useQuery({
    queryKey: ["my-saved-shows", userId],
    enabled: !!userId,
    queryFn: async () => {
      const saved = await q<Row[]>(sb.from("saved_events").select("*").eq("user_id", userId));
      if (saved.length === 0) return [];
      const ids = uniqueIds(saved.map((row) => row["event_id"]));
      const events = await q<Row[]>(
        sb.from("tour_events").select("id,city,country,venue,event_date,slug").in("id", ids),
      );
      const byId = new Map(events.map((event) => [String(event["id"]), event]));
      return saved
        .map((row) => byId.get(String(row["event_id"] ?? "")))
        .filter((event): event is Row => Boolean(event));
    },
  });
}

export function useMyContactMessages(userId?: string | null) {
  return useQuery({
    queryKey: ["my-messages", userId],
    enabled: !!userId,
    queryFn: () =>
      q<Row[]>(
        sb.from("contact_messages").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(20),
      ),
  });
}
