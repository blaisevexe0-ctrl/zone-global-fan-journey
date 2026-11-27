export type SalesMode = "open" | "paused" | "closed" | "scheduled";

export interface SalesState { label: string; canTry: boolean; tone: "open" | "soon" | "closed"; detail?: string }

/** Customer-facing sales status. Mirrors zone_reserve: manual Open/Pause/Close override any schedule. */
export function salesState(ev: { status: string | null; payload: Record<string, unknown> | null }, now = new Date()): SalesState {
  const p = ev.payload ?? {};
  const mode = (p["salesControl"] as SalesMode | undefined) ?? "scheduled";
  const status = ev.status ?? "Upcoming";
  if (["Cancelled", "Unpublished", "Draft"].includes(status)) return { label: status, canTry: false, tone: "closed" };
  if (status === "To Be Announced") return { label: "To Be Announced", canTry: false, tone: "soon" };
  if (status === "Completed") return { label: "Completed", canTry: false, tone: "closed" };
  if (mode === "open") return { label: "Sales Open", canTry: true, tone: "open" };
  if (mode === "paused") return { label: "Sales Paused", canTry: false, tone: "soon", detail: "Sales are temporarily paused." };
  if (mode === "closed") return { label: "Sales Closed", canTry: false, tone: "closed" };
  const openAt = p["salesOpenAt"] ? new Date(String(p["salesOpenAt"])) : null;
  const closeAt = p["salesCloseAt"] ? new Date(String(p["salesCloseAt"])) : null;
  if (openAt) {
    if (now < openAt) return { label: "Opening Soon", canTry: false, tone: "soon", detail: openAt.toISOString() };
    if (closeAt && now > closeAt) return { label: "Sales Ended", canTry: false, tone: "closed" };
    return { label: "Sales Open", canTry: true, tone: "open" };
  }
  if (status === "General Sale Open" || status === "Presale Open") return { label: status, canTry: true, tone: "open" };
  // Presale windows from existing schedules
  return { label: status === "Upcoming" ? "Sales Not Yet Open" : status, canTry: true, tone: "soon" };
}
