import { useMemo, useState } from "react";
import { History, Search } from "lucide-react";
import { dateTime } from "@/lib/format";
import { AdminPage, Notice, Panel, TextInput } from "../ui";
import { useRows } from "./common";

export function LogsSection() {
  const logs = useRows("activity_logs", { column: "created_at", ascending: false });
  const profiles = useRows("profiles");
  const [query, setQuery] = useState("");

  const rows = logs.data ?? [];
  const profileRows = profiles.data ?? [];
  const nameFor = (id: unknown) => String(profileRows.find((profile) => profile.id === id)?.full_name ?? (id ? "System" : "System"));

  const filtered = useMemo(
    () =>
      rows.filter((row) =>
        !query.trim()
          ? true
          : `${row.action ?? ""} ${JSON.stringify(row.detail ?? {})} ${nameFor(row.user_id)}`.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, query, profileRows],
  );

  return (
    <AdminPage eyebrow="Governance" title="Activity Logs" description="Every admin action recorded by the dashboard: status changes, publishing, approvals and content edits.">
      <Notice title="Append-only audit trail" tone="info">
        Logs are written automatically whenever an admin changes a record here. Entries cannot be edited or deleted from the dashboard.
      </Notice>

      <Panel
        title="Recent activity"
        description={`${filtered.length} of ${rows.length} entries`}
        actions={
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <TextInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search action or detail…" className="w-56 pl-8" />
          </div>
        }
      >
        {logs.isLoading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Loading activity…</p>
        ) : filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{query ? "No entries match this search." : "No activity recorded yet."}</p>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-2 py-2 font-semibold">When</th>
                  <th className="px-2 py-2 font-semibold">Admin</th>
                  <th className="px-2 py-2 font-semibold">Action</th>
                  <th className="px-2 py-2 font-semibold">Detail</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 200).map((row) => (
                  <tr key={String(row.id ?? `${row.created_at}-${row.action}`)} className="border-b border-border/60 last:border-0">
                    <td className="whitespace-nowrap px-2 py-2.5 text-xs text-muted-foreground">{dateTime(row.created_at)}</td>
                    <td className="px-2 py-2.5">{nameFor(row.user_id)}</td>
                    <td className="px-2 py-2.5">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs"><History className="h-3 w-3 text-muted-foreground" />{String(row.action ?? "—")}</span>
                    </td>
                    <td className="px-2 py-2.5">
                      <span className="block max-w-[420px] truncate text-xs text-muted-foreground">{JSON.stringify(row.detail ?? {})}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {filtered.length > 200 && <p className="mt-2 text-xs text-muted-foreground">Showing the 200 most recent matching entries.</p>}
      </Panel>
    </AdminPage>
  );
}
