/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { sb } from "./db";

/** Generic row shape for admin CRUD on tables outside the generated types.
 * Typed as `any` on purpose: PostgREST rows are dynamic and strict index-signature
 * access would force bracket notation everywhere in the dashboard. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = any;

/** site_settings keys used by the dashboard. Everything here is admin-editable. */
export const ADMIN_KEYS = {
  settings: "admin.settings",
  paymentMethods: "admin.paymentMethods",
  directory: "admin.directory",
  tour: "admin.tour",
} as const;

export interface OrderSpec {
  column: string;
  ascending?: boolean;
}

export async function listRows(table: string, order?: OrderSpec): Promise<Row[]> {
  let qy = sb.from(table).select("*");
  if (order) qy = qy.order(order.column, { ascending: order.ascending ?? true });
  const { data, error } = await qy;
  if (error) throw error;
  return (data ?? []) as Row[];
}

export async function countRows(table: string, match?: Record<string, string | number | boolean>): Promise<number> {
  let qy = sb.from(table).select("*", { count: "exact", head: true });
  for (const [key, value] of Object.entries(match ?? {})) qy = qy.eq(key, value);
  const { count, error } = await qy;
  if (error) throw error;
  return count ?? 0;
}

export async function insertRow(table: string, values: Row): Promise<Row> {
  const { data, error } = await sb.from(table).insert(values).select("*").single();
  if (error) throw error;
  return data as Row;
}

export async function updateRow(table: string, id: string | number, values: Row): Promise<Row> {
  const { data, error } = await sb.from(table).update(values).eq("id", id).select("*").single();
  if (error) throw error;
  return data as Row;
}

export async function deleteRow(table: string, id: string | number): Promise<void> {
  const { error } = await sb.from(table).delete().eq("id", id);
  if (error) throw error;
}

/** Admin audit trail. Never throws: logging must not break the action itself. */
export async function logActivity(action: string, detail: Row = {}): Promise<void> {
  try {
    const { data } = await sb.auth.getUser();
    const uid = data?.user?.id ?? null;
    if (!uid) return;
    await sb.from("activity_logs").insert({ user_id: uid, action, detail });
  } catch {
    /* logging is best-effort */
  }
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const { data, error } = await sb.from("site_settings").select("payload").eq("key", key).maybeSingle();
  if (error) throw error;
  const payload = (data?.payload ?? null) as T | null;
  if (payload == null) return fallback;
  if (typeof fallback === "object" && fallback !== null && !Array.isArray(fallback) && typeof payload === "object") {
    return { ...(fallback as Row), ...(payload as Row) } as T;
  }
  return payload;
}

export async function saveSetting(key: string, payload: unknown): Promise<void> {
  const { error } = await sb.from("site_settings").upsert({ key, payload }, { onConflict: "key" });
  if (error) throw error;
}

export function useAdminRows(table: string, order?: OrderSpec) {
  return useQuery({
    queryKey: ["admin", table, order?.column ?? "", order?.ascending ?? true],
    queryFn: () => listRows(table, order),
  });
}

export function useSiteSetting<T>(key: string, fallback: T) {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["setting", key], queryFn: () => getSetting<T>(key, fallback) });
  async function save(payload: T) {
    await saveSetting(key, payload);
    await qc.invalidateQueries({ queryKey: ["setting", key] });
  }
  return { value: (query.data ?? fallback) as T, loading: query.isLoading, error: query.error, save };
}

/** Reservation / order reference such as ZONE-T4K9P2QX. */
export function makeRef(prefix = "ZONE"): string {
  const raw = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().replace(/-/g, "")
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `${prefix}-${raw.slice(0, 8).toUpperCase()}`;
}

/** Resolve rows without letting one blocked table break a whole page. */
export async function attempt<T>(run: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await run();
  } catch {
    return fallback;
  }
}

export function sum(rows: Row[], key: string, only?: (row: Row) => boolean): number {
  return rows.reduce((total, row) => (only && !only(row) ? total : total + Number(row[key] ?? 0)), 0);
}

export const PAYMENT_METHOD_DEFAULTS = [
  { id: "gcash", name: "GCash", account: "", instructions: "Send the exact amount via GCash, then paste the reference number in your reservation.", active: true },
  { id: "maya", name: "Maya", account: "", instructions: "Send the exact amount via Maya, then paste the reference number in your reservation.", active: true },
  { id: "bank", name: "Bank Transfer", account: "", instructions: "Transfer to the CM Entertainment account and keep the transaction reference.", active: true },
];

export const PAYMENT_STATUS_OPTIONS = ["Pending", "Processing", "Awaiting Confirmation", "Paid", "Failed", "Cancelled", "Refunded"];
export const RESERVATION_STATUS_OPTIONS = ["Pending", "Approved", "Rejected", "Cancelled", "Completed"];
export const TICKET_CATEGORIES = ["General Admission", "VIP", "VVIP", "Presale", "Membership Presale", "Regular Sale"];
export const EVENT_STATUS_OPTIONS = ["Draft", "To Be Announced", "Upcoming", "Presale Open", "General Sale Open", "Sales Paused", "Sold Out", "Completed", "Cancelled", "Unpublished"];
