import { queryOptions } from "@tanstack/react-query";
import { sb } from "./db";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Row = Record<string, any>;

async function q<T = Row[]>(p: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw error;
  return (data ?? []) as T;
}

export const eventsQuery = queryOptions({
  queryKey: ["events"],
  queryFn: () => q(sb.from("tour_events").select("*").order("event_date", { ascending: true })),
});
export const eventQuery = (id: string) => queryOptions({
  queryKey: ["event", id],
  queryFn: async () => {
    const ev = await q<Row | null>(sb.from("tour_events").select("*").or(`id.eq.${/^[0-9a-f-]{36}$/i.test(id) ? id : "00000000-0000-0000-0000-000000000000"},slug.eq.${id}`).maybeSingle());
    if (!ev) return null;
    const types = await q(sb.from("ticket_types").select("*").eq("event_id", ev["id"]).order("price", { ascending: false }));
    return { ev, types };
  },
});
export const ticketTypesQuery = queryOptions({
  queryKey: ["ticket-types"],
  queryFn: () => q(sb.from("ticket_types").select("*").order("price", { ascending: true })),
});
export const announcementsQuery = queryOptions({
  queryKey: ["announcements"],
  queryFn: () => q(sb.from("Announcement").select("*").eq("Status", "Published").order("published_at", { ascending: false, nullsFirst: false })),
});
export const releasesQuery = queryOptions({
  queryKey: ["releases"],
  queryFn: () => q(sb.from("releases").select("*").eq("status", "Published").order("release_date", { ascending: false, nullsFirst: false })),
});
export const artistsQuery = queryOptions({
  queryKey: ["artists"],
  queryFn: () => q(sb.from("artists").select("*").eq("Status", "Published").order("sort_order")),
});
export const productsQuery = queryOptions({
  queryKey: ["products"],
  queryFn: () => q(sb.from("products").select("*").eq("published", true).order("created_at", { ascending: false })),
});
export const plansQuery = queryOptions({
  queryKey: ["plans"],
  queryFn: () => q(sb.from("membership_plans").select("*").eq("active", true).order("sort_order")),
});
export { q };
