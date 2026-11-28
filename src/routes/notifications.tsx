import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bell, BellOff, CheckCheck, Trash2 } from "lucide-react";
import { useUser } from "@/lib/auth";
import {
  deleteAllNotifications,
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  setNotificationRead,
} from "@/lib/notifications";
import { Container, Empty, Loading, PageHeader } from "@/components/site/ui";
import { Button } from "@/components/ui/button";
import { dateTime } from "@/lib/format";
import { meta } from "@/lib/seo";

function NotificationsPage() {
  const user = useUser();
  const qc = useQueryClient();
  const userId = user.data?.id;
  const [filter, setFilter] = useState<"all" | "unread">("all");
  // Auth state resolves differently on the server (pending) and the client (session
  // restored from storage), so the first paint must not depend on it. Rendering the
  // loading state until mount keeps server HTML and the hydration pass identical.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const notifications = useQuery({
    queryKey: ["notifications", userId],
    enabled: !!userId,
    queryFn: () => listNotifications(userId as string),
  });

  const rows = notifications.data ?? [];
  const unread = rows.filter((n) => !n.is_read).length;
  const visible = useMemo(() => (filter === "unread" ? rows.filter((n) => !n.is_read) : rows), [rows, filter]);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["notifications", userId] });

  const toggleRead = useMutation({
    mutationFn: ({ id, isRead }: { id: string; isRead: boolean }) => setNotificationRead(id, isRead),
    onSuccess: invalidate,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update the notification."),
  });

  const markAll = useMutation({
    mutationFn: () => markAllNotificationsRead(userId as string),
    onSuccess: () => {
      invalidate();
      toast.success("All notifications marked as read.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not mark notifications as read."),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteNotification(id),
    onSuccess: invalidate,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete the notification."),
  });

  const clearAll = useMutation({
    mutationFn: () => deleteAllNotifications(userId as string),
    onSuccess: () => {
      invalidate();
      toast.success("Notifications cleared.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not clear notifications."),
  });

  return (
    <>
      <PageHeader eyebrow="My Account" title="Notifications" subtitle="Releases, tours, orders and membership updates addressed to you." />
      <Container className="max-w-3xl">
        {!mounted ? (
          <Loading label="Loading notifications" />
        ) : !user.isLoading && !userId ? (
          <Empty
            title="Sign in to see your notifications"
            body="Notifications are private to your account."
            action={
              <Button asChild>
                <Link to="/auth">Sign in</Link>
              </Button>
            }
          />
        ) : notifications.isLoading ? (
          <Loading label="Loading notifications" />
        ) : notifications.error ? (
          <Empty title="Notifications could not be loaded" body={notifications.error instanceof Error ? notifications.error.message : "Please try again."} />
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-md border border-border p-1">
                {(["all", "unread"] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    aria-pressed={filter === key}
                    className={`rounded px-3 py-1.5 text-xs font-semibold uppercase tracking-wider ${
                      filter === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {key === "all" ? `All (${rows.length})` : `Unread (${unread})`}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => markAll.mutate()} disabled={markAll.isPending || unread === 0}>
                  <CheckCheck className="mr-2 h-4 w-4" /> Mark all as read
                </Button>
                <Button variant="ghost" size="sm" onClick={() => clearAll.mutate()} disabled={clearAll.isPending || rows.length === 0}>
                  <Trash2 className="mr-2 h-4 w-4" /> Clear all
                </Button>
              </div>
            </div>

            {visible.length === 0 ? (
              <Empty
                title={filter === "unread" ? "No unread notifications" : "Nothing here yet"}
                body="You will be notified here when the team publishes releases, opens tour dates or updates your orders."
              />
            ) : (
              <ul className="space-y-2">
                {visible.map((n) => (
                  <li
                    key={n.id}
                    className={`rounded-lg border p-4 ${n.is_read ? "border-border bg-card" : "border-primary/40 bg-primary/5"}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground">
                          {n.is_read ? <BellOff className="h-3 w-3" /> : <Bell className="h-3 w-3 text-primary" />}
                          {n.category || "Update"} · {dateTime(n.created_at)}
                        </p>
                        <p className="mt-1 font-semibold">{n.title}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{n.message}</p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleRead.mutate({ id: n.id, isRead: !n.is_read })}
                          disabled={toggleRead.isPending}
                        >
                          {n.is_read ? "Unread" : "Read"}
                        </Button>
                        <Button variant="ghost" size="sm" aria-label="Delete notification" onClick={() => remove.mutate(n.id)} disabled={remove.isPending}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Container>
    </>
  );
}

export const Route = createFileRoute("/notifications")({
  head: () => meta("Notifications", "Your ZONÉ account notifications."),
  component: NotificationsPage,
});
