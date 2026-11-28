import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminPage, Panel, StatCard, Pill, Notice, Button } from "@/components/admin/ui";
import { sb, errMsg } from "@/lib/db";
import { dateTime } from "@/lib/format";
import { broadcastNotification, deleteNotification, NOTIFICATION_CATEGORIES, type Audience, type Notification } from "@/lib/notifications";

const field = "w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

export function NotificationsSection() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<string>(NOTIFICATION_CATEGORIES[0]);
  const [audience, setAudience] = useState<Audience>("all");
  const [email, setEmail] = useState("");

  const recent = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: async () => {
      const { data, error } = await sb
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as Notification[];
    },
  });

  const members = useQuery({
    queryKey: ["admin-notification-members"],
    queryFn: async () => {
      const { data, error } = await sb.from("profiles").select("id").limit(500);
      if (error) throw error;
      return (data ?? []).length as number;
    },
  });

  const rows = recent.data ?? [];
  const unread = rows.filter((n) => !n.is_read).length;

  const send = useMutation({
    mutationFn: () =>
      broadcastNotification({
        title,
        message,
        category,
        audience,
        email,
      }),
    onSuccess: (sent) => {
      toast.success(`Notification delivered to ${sent} member${sent === 1 ? "" : "s"}.`);
      setTitle("");
      setMessage("");
      qc.invalidateQueries({ queryKey: ["admin-notifications"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "The notification could not be sent."),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteNotification(id),
    onSuccess: () => {
      toast.success("Notification deleted.");
      qc.invalidateQueries({ queryKey: ["admin-notifications"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "The notification could not be deleted."),
  });

  return (
    <AdminPage
      eyebrow="Community"
      title="Notifications"
      description="Send account notifications to every member or a single member, and review what has been delivered."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Delivered" value={rows.length} hint="Most recent 100 records" />
        <StatCard label="Unread" value={unread} tone={unread > 0 ? "warning" : "success"} hint="Across delivered notifications" />
        <StatCard label="Member accounts" value={members.data ?? "—"} hint="Broadcast recipients" />
      </div>

      <Notice title="Notifications are delivered to real accounts" tone="info">
        A broadcast writes one record per member account. Members can mark notifications as read or delete them in their own
        notification center at <strong>/notifications</strong>. Nothing is sent by email.
      </Notice>

      <Panel title="Send a notification" description="Required: a title and a message.">
        <div className="grid gap-3">
          <label className="grid gap-1 text-sm">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">Title</span>
            <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New single is out now" />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">Message</span>
            <textarea
              className={`${field} min-h-24`}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell members what changed."
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">
              <span className="text-xs uppercase tracking-widest text-muted-foreground">Category</span>
              <select className={field} value={category} onChange={(e) => setCategory(e.target.value)}>
                {NOTIFICATION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="text-xs uppercase tracking-widest text-muted-foreground">Audience</span>
              <select className={field} value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
                <option value="all">Every member account</option>
                <option value="single">One member</option>
              </select>
            </label>
          </div>
          {audience === "single" ? (
            <label className="grid gap-1 text-sm">
              <span className="text-xs uppercase tracking-widest text-muted-foreground">Member username or name</span>
              <input className={field} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="username" />
            </label>
          ) : null}
          <div>
            <Button onClick={() => send.mutate()} disabled={send.isPending}>
              {send.isPending ? "Sending…" : "Send notification"}
            </Button>
          </div>
        </div>
      </Panel>

      <Panel title="Recently delivered" description="Newest 100 notifications.">
        {recent.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading notifications…</p>
        ) : recent.error ? (
          <p className="text-sm text-destructive">{errMsg(recent.error)}</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No notifications have been sent yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-widest text-muted-foreground">
                  <th className="py-2 pr-3">Notification</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">State</th>
                  <th className="py-2 pr-3">Sent</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {rows.map((n) => (
                  <tr key={n.id} className="border-b border-border/60">
                    <td className="py-2 pr-3">
                      <p className="font-medium">{n.title}</p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">{n.message}</p>
                    </td>
                    <td className="py-2 pr-3">
                      <Pill>{n.category || "Update"}</Pill>
                    </td>
                    <td className="py-2 pr-3">
                      <Pill tone={n.is_read ? "success" : "warning"}>{n.is_read ? "Read" : "Unread"}</Pill>
                    </td>
                    <td className="py-2 pr-3 text-xs text-muted-foreground">{dateTime(n.created_at)}</td>
                    <td className="py-2 text-right">
                      <Button variant="ghost" size="sm" onClick={() => remove.mutate(n.id)} disabled={remove.isPending}>
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </AdminPage>
  );
}
