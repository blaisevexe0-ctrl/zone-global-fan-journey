/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { errMsg } from "@/lib/db";
import { logActivity, updateRow, useAdminRows, type OrderSpec, type Row } from "@/lib/admin";
import { autoPublish, autoUnpublish, draftFromRow, looksPublished } from "@/lib/publish";

/** Publishes the matching community feed entry for a row that just went live. */
async function syncFeedEntry(table: string, row: Row, status: string, queryClient: ReturnType<typeof useQueryClient>) {
  try {
    const draft = looksPublished(status) ? draftFromRow(table, { ...row, status }) : null;
    if (draft) {
      const result = await autoPublish(draft);
      if (result.created) toast.success(result.message);
    } else {
      await autoUnpublish(table, String(row.id));
    }
    await queryClient.invalidateQueries({ queryKey: ["community"] });
    await queryClient.invalidateQueries({ queryKey: ["admin-summary"] });
  } catch (error) {
    toast.error(`Community feed not updated: ${errMsg(error)}`);
  }
}

/** Inline status control that writes straight to Supabase and records an activity log. */
export function QuickStatus({
  table,
  row,
  field,
  options,
  invalidateKeys = [],
  label,
}: {
  table: string;
  row: Row;
  field: string;
  options: string[];
  invalidateKeys?: string[];
  label?: string;
}) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const value = String(row[field] ?? "");

  async function change(next: string) {
    if (next === value) return;
    setBusy(true);
    try {
      await updateRow(table, row.id, { [field]: next });
      await logActivity(`${table}.${field}`, { id: row.id, from: value, to: next });
      if (field === "status") await syncFeedEntry(table, row, next, queryClient);
      await queryClient.invalidateQueries({ queryKey: ["admin", table] });
      for (const key of invalidateKeys) await queryClient.invalidateQueries({ queryKey: [key] });
      await queryClient.invalidateQueries({ queryKey: ["admin-summary"] });
      toast.success(`${label ?? "Status"} set to ${next}`);
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-1">
      <select
        value={value}
        onChange={(event) => change(event.target.value)}
        disabled={busy}
        className={cn(
          "rounded-md border border-border bg-background px-2 py-1 text-xs font-semibold text-foreground outline-none focus:border-primary",
          busy && "opacity-60",
        )}
      >
        {!options.includes(value) && <option value={value}>{value || "—"}</option>}
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {busy && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
    </span>
  );
}

/** Publish / unpublish toggle for rows that carry a status column. */
export function PublishToggle({ table, row, on = "Upcoming", off = "Unpublished", invalidateKeys = [] }: { table: string; row: Row; on?: string; off?: string; invalidateKeys?: string[] }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const isLive = !/unpublished|draft|to be announced/i.test(String(row.status ?? ""));

  async function toggle() {
    setBusy(true);
    try {
      const next = isLive ? off : on;
      await updateRow(table, row.id, { status: next });
      await logActivity(`${table}.${isLive ? "unpublish" : "publish"}`, { id: row.id, status: next });
      await syncFeedEntry(table, row, next, queryClient);
      await queryClient.invalidateQueries({ queryKey: ["admin", table] });
      for (const key of invalidateKeys) await queryClient.invalidateQueries({ queryKey: [key] });
      await queryClient.invalidateQueries({ queryKey: ["admin-summary"] });
      toast.success(isLive ? "Unpublished" : "Published");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold uppercase tracking-wider transition disabled:opacity-60",
        isLive ? "border-warning/40 bg-warning/10 text-warning hover:bg-warning/20" : "border-success/40 bg-success/10 text-success hover:bg-success/20",
      )}
    >
      {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
      {isLive ? "Unpublish" : "Publish"}
    </button>
  );
}

/** Loads every row of a table for read-only cross-reference panels. */
export function useRows(table: string, order?: OrderSpec) {
  return useAdminRows(table, order);
}

export function eventLabel(events: Row[], id: unknown): string {
  const found = events.find((event) => event.id === id);
  return found ? String(found.event_name ?? "Event") : "—";
}

export function eventDate(events: Row[], id: unknown): string {
  const found = events.find((event) => event.id === id);
  return found?.event_date ? String(found.event_date) : "";
}
