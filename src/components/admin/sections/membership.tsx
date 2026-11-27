import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { sb, errMsg } from "@/lib/db";
import { logActivity, useSiteSetting, type Row } from "@/lib/admin";
import { dateTime, money } from "@/lib/format";
import { AdminPage, Button, ListEditor, Notice, Panel, Pill, StatCard, type ColumnSpec, type FieldSpec } from "../ui";
import { useRows } from "./common";

const MEMBERSHIP_DEFAULTS = {
  tiers: [] as Row[],
  verificationNote: "Membership applications are reviewed manually. Approve only after verifying the fan's details.",
  benefits: "",
};

const TIER_FIELDS: FieldSpec[] = [
  { key: "name", label: "Tier name", required: true, placeholder: "ZONÉ Insider" },
  { key: "price", label: "Annual price", type: "number", step: "0.01" },
  { key: "durationMonths", label: "Duration (months)", type: "number", step: "1" },
  { key: "presaleAccess", label: "Membership presale access", type: "select", options: ["Included", "Not included"] },
  { key: "benefits", label: "Benefits", type: "textarea" },
  { key: "status", label: "Status", type: "select", options: ["Active", "Inactive"] },
];

const TIER_COLUMNS: ColumnSpec[] = [
  { key: "name", label: "Tier", render: (row) => <span className="font-medium">{String(row.name ?? "—")}</span> },
  { key: "price", label: "Price", render: (row) => money(Number(row.price ?? 0)) },
  { key: "durationMonths", label: "Months", render: (row) => String(row.durationMonths ?? "12") },
  { key: "presaleAccess", label: "Presale", render: (row) => <Pill>{String(row.presaleAccess ?? "Included")}</Pill> },
  { key: "status", label: "Status", render: (row) => <Pill>{String(row.status ?? "Active")}</Pill> },
];

const REVIEW_STATUSES = ["Pending", "Approved", "Rejected", "Needs Info"];

export function MembershipSection() {
  const queryClient = useQueryClient();
  const settings = useSiteSetting("admin.membership", MEMBERSHIP_DEFAULTS);
  const applications = useRows("membership_applications", { column: "created_at", ascending: false });
  const memberships = useRows("memberships");
  const profiles = useRows("profiles");
  const [busyId, setBusyId] = useState<string | null>(null);

  const apps = applications.data ?? [];
  const members = memberships.data ?? [];
  const profileRows = profiles.data ?? [];
  const pending = apps.filter((row) => String(row.status ?? "").toLowerCase() === "pending");

  async function review(row: Row, approve: boolean) {
    setBusyId(String(row.id));
    try {
      const { error } = await sb.rpc("zone_review_membership", {
        p_application: row.id,
        p_approve: approve,
        p_note: approve ? "Approved by admin" : "Rejected by admin",
      });
      if (error) throw error;
      await logActivity(approve ? "membership.approve" : "membership.reject", { application: row.id, name: row.full_name });
      await queryClient.invalidateQueries({ queryKey: ["admin", "membership_applications"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "memberships"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-summary"] });
      toast.success(approve ? "Membership approved" : "Application rejected");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusyId(null);
    }
  }

  const nameFor = (userId: unknown) => String(profileRows.find((profile) => profile.id === userId)?.full_name ?? "Member");

  return (
    <AdminPage
      eyebrow="Community"
      title="Membership Management"
      description="Tiers, verification queue and active members. Approving an application creates the member record and presale access."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Pending applications" value={pending.length} tone={pending.length ? "warning" : "default"} icon={<BadgeCheck className="h-4 w-4" />} />
        <StatCard label="Active members" value={members.length} tone="success" icon={<BadgeCheck className="h-4 w-4" />} />
        <StatCard label="Tiers configured" value={settings.value.tiers.length} icon={<BadgeCheck className="h-4 w-4" />} />
      </div>

      <Notice title="Verification is manual" tone="warning">
        Approval runs the database function <code>zone_review_membership</code>, which sets the member status and issues a member code. Reject only after review.
      </Notice>

      <Panel title="Applications to review" description="Newest first. Approve or reject to update the customer's membership status.">
        {applications.isLoading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Loading applications…</p>
        ) : apps.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No membership applications yet.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-2 py-2 font-semibold">Applicant</th>
                  <th className="px-2 py-2 font-semibold">Country</th>
                  <th className="px-2 py-2 font-semibold">Birth year</th>
                  <th className="px-2 py-2 font-semibold">Status</th>
                  <th className="px-2 py-2 font-semibold">Submitted</th>
                  <th className="px-2 py-2 text-right font-semibold">Decision</th>
                </tr>
              </thead>
              <tbody>
                {apps.map((row) => {
                  const status = String(row.status ?? "Pending");
                  const decided = /approved|rejected/i.test(status);
                  return (
                    <tr key={String(row.id)} className="border-b border-border/60 last:border-0">
                      <td className="px-2 py-2.5">
                        <p className="font-medium">{String(row.full_name ?? "—")}</p>
                        <p className="text-xs text-muted-foreground">{String(row.note ?? "")}</p>
                      </td>
                      <td className="px-2 py-2.5 text-muted-foreground">{String(row.country ?? "—")}</td>
                      <td className="px-2 py-2.5 text-muted-foreground">{String(row.birth_year ?? "—")}</td>
                      <td className="px-2 py-2.5"><Pill>{status}</Pill>{row.member_code && <span className="ml-1 font-mono text-[11px] text-muted-foreground">{String(row.member_code)}</span>}</td>
                      <td className="px-2 py-2.5 text-xs text-muted-foreground">{dateTime(row.created_at)}</td>
                      <td className="px-2 py-2.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {busyId === String(row.id) && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                          <Button size="sm" variant="outline" busy={busyId === String(row.id)} disabled={decided} onClick={() => review(row, false)}>Reject</Button>
                          <Button size="sm" busy={busyId === String(row.id)} disabled={decided} onClick={() => review(row, true)}>Approve</Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Active members" description="Member records with tier, code and expiry.">
        {members.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No members yet — approve an application to create one.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {members.map((row) => (
              <li key={String(row.user_id)} className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
                <div>
                  <p className="font-medium">{nameFor(row.user_id)}</p>
                  <p className="text-xs text-muted-foreground">{String(row.tier ?? "Member")} · expires {dateTime(row.expires_at)}</p>
                </div>
                <span className="font-mono text-xs">{String(row.code ?? "—")}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <ListEditor
        title="Membership tiers"
        description="Tier names, pricing, duration and presale access. Stored in site_settings (admin.membership)."
        items={settings.value.tiers}
        onChange={(items) => settings.save({ ...settings.value, tiers: items })}
        fields={TIER_FIELDS}
        columns={TIER_COLUMNS}
        searchKeys={["name", "status"]}
        defaults={{ status: "Active", presaleAccess: "Included", durationMonths: 12 }}
        addLabel="Add tier"
        emptyLabel="No tiers configured"
        note={
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Review guidance shown to staff</p>
            <textarea
              defaultValue={settings.value.verificationNote}
              onBlur={(event) => settings.save({ ...settings.value, verificationNote: event.target.value }).catch(() => undefined)}
              className="min-h-[70px] w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
        }
      />

      <Panel title="Application statuses" description="Statuses an application can be set to.">
        <div className="flex flex-wrap gap-2">
          {REVIEW_STATUSES.map((status) => (
            <Pill key={status}>{status}</Pill>
          ))}
        </div>
      </Panel>
    </AdminPage>
  );
}
