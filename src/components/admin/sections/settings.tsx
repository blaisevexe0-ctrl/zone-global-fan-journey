import { useState } from "react";
import { KeyRound, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase, errMsg } from "@/lib/db";
import { useSiteSetting, type Row } from "@/lib/admin";
import { useUser } from "@/lib/auth";
import { AdminPage, Button, Notice, Panel, RecordForm, TextInput, type FieldSpec } from "../ui";
import { useRows } from "./common";

const SETTINGS_DEFAULTS = {
  siteTitle: "ZONÉ Official Global Fan Portal",
  company: "CM ENTERTAINMENT",
  currency: "PHP",
  timezone: "Asia/Manila",
  supportEmail: "",
  salesNotice: "",
  maintenanceMode: false,
  reservationsOpen: true,
  merchOrdersOpen: true,
  membershipOpen: true,
};

const FIELDS: FieldSpec[] = [
  { key: "siteTitle", label: "Site title", required: true },
  { key: "company", label: "Company", required: true },
  { key: "currency", label: "Currency code", hint: "Used for ticket, merch and membership prices." },
  { key: "timezone", label: "Default timezone" },
  { key: "supportEmail", label: "Support email", type: "email" },
  { key: "salesNotice", label: "Sales notice", type: "textarea", hint: "Shown above ticket categories." },
  { key: "reservationsOpen", label: "Accept new reservations", type: "checkbox" },
  { key: "merchOrdersOpen", label: "Accept merchandise orders", type: "checkbox" },
  { key: "membershipOpen", label: "Accept membership applications", type: "checkbox" },
  { key: "maintenanceMode", label: "Maintenance mode", type: "checkbox" },
];

export function SettingsSection() {
  const settings = useSiteSetting("admin.settings", SETTINGS_DEFAULTS);
  const user = useUser();
  const roles = useRows("user_roles");
  const profiles = useRows("profiles");
  const [editing, setEditing] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  async function save(values: Row) {
    try {
      await settings.save({ ...(settings.value as Row), ...values });
      setEditing(false);
      toast.success("Settings saved");
    } catch (error) {
      toast.error(errMsg(error));
    }
  }

  async function changePassword() {
    if (password.length < 8) {
      toast.error("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword("");
      setConfirm("");
      toast.success("Password updated");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setSavingPassword(false);
    }
  }

  const admins = (roles.data ?? []).filter((row) => String(row.role ?? "").includes("admin"));
  const nameFor = (id: unknown) => String((profiles.data ?? []).find((profile) => profile.id === id)?.full_name ?? "—");

  return (
    <AdminPage eyebrow="Configuration" title="Admin Settings" description="Store-wide defaults, sales switches and your administrator account.">
      <Notice title="Changes apply immediately" tone="info">
        Settings are stored in Supabase and used by the reservation, merchandise and membership flows.
      </Notice>

      <Panel
        title="General settings"
        description="Branding, currency and sales availability."
        actions={<Button size="sm" variant="outline" onClick={() => setEditing(!editing)}>{editing ? "Close" : "Edit settings"}</Button>}
      >
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <Value label="Site title" value={settings.value.siteTitle} />
          <Value label="Company" value={settings.value.company} />
          <Value label="Currency" value={settings.value.currency} />
          <Value label="Timezone" value={settings.value.timezone} />
          <Value label="Support email" value={settings.value.supportEmail} />
          <Value label="Reservations" value={settings.value.reservationsOpen ? "Open" : "Closed"} />
          <Value label="Merch orders" value={settings.value.merchOrdersOpen ? "Open" : "Closed"} />
          <Value label="Membership" value={settings.value.membershipOpen ? "Open" : "Closed"} />
          <Value label="Maintenance" value={settings.value.maintenanceMode ? "On" : "Off"} />
        </div>
        {editing && (
          <div className="mt-4 border-t border-border pt-4">
            <RecordForm
              fields={FIELDS}
              initial={settings.value as Row}
              submitLabel="Save settings"
              onSubmit={save}
              onCancel={() => setEditing(false)}
            />
          </div>
        )}
      </Panel>

      <Panel title="Administrator account" description="Signed in as">
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <Value label="Email" value={user.data?.email ?? "—"} />
          <Value label="User ID" value={user.data?.id ?? "—"} />
        </div>
        <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="text-sm">
            <span className="mb-1 block text-[11px] uppercase tracking-wider text-muted-foreground">New password</span>
            <TextInput type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" autoComplete="new-password" />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-[11px] uppercase tracking-wider text-muted-foreground">Confirm password</span>
            <TextInput type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Repeat password" autoComplete="new-password" />
          </label>
          <Button onClick={changePassword} disabled={savingPassword || !password}>
            <KeyRound className="h-4 w-4" /> {savingPassword ? "Updating…" : "Update password"}
          </Button>
        </div>
      </Panel>

      <Panel title="Administrators" description={`${admins.length} account${admins.length === 1 ? "" : "s"} with dashboard access`}>
        {roles.isLoading ? (
          <p className="py-4 text-sm text-muted-foreground">Loading administrators…</p>
        ) : admins.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">No administrator roles recorded.</p>
        ) : (
          <ul className="divide-y divide-border/60 text-sm">
            {admins.map((row) => (
              <li key={String(row.id ?? `${row.user_id}-${row.role}`)} className="flex items-center justify-between gap-3 py-2.5">
                <span className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />{nameFor(row.user_id)}</span>
                <span className="font-mono text-xs text-muted-foreground">{String(row.role ?? "admin")}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Save className="h-3 w-3" /> Roles are managed in the database with Row Level Security; dashboard access requires an admin role.</p>
      </Panel>
    </AdminPage>
  );
}

function Value({ label, value }: { label: string; value?: string | boolean }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="break-words font-medium">{value === "" || value === undefined || value === null ? "—" : String(value)}</p>
    </div>
  );
}
