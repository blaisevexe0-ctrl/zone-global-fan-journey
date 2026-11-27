export const ADMIN_TZ = "Asia/Manila";

export function tzOf(raw?: string | null): string {
  return (raw ?? ADMIN_TZ).split(" ")[0] || ADMIN_TZ;
}

export function money(amount: number | string | null | undefined, currency = "PHP"): string {
  const n = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

export function dateTime(iso: string | null | undefined, tz = ADMIN_TZ): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: tz, month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZoneName: "short",
  }).format(new Date(iso));
}

export function dateOnly(iso: string | null | undefined, tz = ADMIN_TZ): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-US", { timeZone: tz, month: "long", day: "numeric", year: "numeric" }).format(new Date(iso));
}

/** Convert an ISO instant to a value for <input type="datetime-local"> in a given timezone. */
export function toLocalInput(iso: string | null | undefined, tz = ADMIN_TZ): string {
  if (!iso) return "";
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(iso));
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const h = g("hour") === "24" ? "00" : g("hour");
  return `${g("year")}-${g("month")}-${g("day")}T${h}:${g("minute")}`;
}

/** Interpret a datetime-local value as wall time in tz, return ISO. */
export function fromLocalInput(value: string, tz = ADMIN_TZ): string | null {
  if (!value) return null;
  const guess = new Date(value + ":00Z");
  const asTz = new Date(toLocalInput(guess.toISOString(), tz) + ":00Z");
  const offset = asTz.getTime() - guess.getTime();
  return new Date(guess.getTime() - offset).toISOString();
}

export const PAYMENT_STATUSES = ["Unpaid", "Pending", "Processing", "Awaiting Confirmation", "Paid", "Failed", "Cancelled", "Expired", "Partially Refunded", "Refunded", "Disputed"];
export const ORDER_STATUSES = ["Awaiting Payment", "Processing", "Packed", "Shipped", "Delivered", "Cancelled", "Refund Requested", "Refunded"];
