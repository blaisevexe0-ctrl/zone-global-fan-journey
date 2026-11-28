import { sb } from "./db";

export type Notification = {
  id: string;
  user_id: string | null;
  title: string;
  message: string;
  category: string;
  is_read: boolean | null;
  created_at: string | null;
};

export const NOTIFICATION_CATEGORIES = ["Release", "Tour", "Shop", "Membership", "Community", "Account", "System"] as const;

export type Audience = "all" | "single";

export async function listNotifications(userId: string): Promise<Notification[]> {
  const { data, error } = await sb
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as Notification[];
}

export async function setNotificationRead(id: string, isRead: boolean): Promise<void> {
  const { error } = await sb.from("notifications").update({ is_read: isRead }).eq("id", id);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const { error } = await sb.from("notifications").update({ is_read: true }).eq("user_id", userId).eq("is_read", false);
  if (error) throw error;
}

export async function deleteNotification(id: string): Promise<void> {
  const { error } = await sb.from("notifications").delete().eq("id", id);
  if (error) throw error;
}

export async function deleteAllNotifications(userId: string): Promise<void> {
  const { error } = await sb.from("notifications").delete().eq("user_id", userId);
  if (error) throw error;
}

/** Resolve recipient profile ids for an admin broadcast. */
async function resolveRecipients(audience: Audience, email: string): Promise<string[]> {
  if (audience === "single") {
    const term = email.trim();
    if (!term) throw new Error("Enter the email address of the recipient.");
    const { data, error } = await sb.from("profiles").select("id, username, full_name").limit(500);
    if (error) throw error;
    const match = ((data ?? []) as { id: string; username?: string | null; full_name?: string | null }[]).find(
      (p) => (p.username ?? "").toLowerCase() === term.toLowerCase() || (p.full_name ?? "").toLowerCase() === term.toLowerCase(),
    );
    if (!match) throw new Error(`No member account matches "${term}".`);
    return [match.id];
  }
  const { data, error } = await sb.from("profiles").select("id").limit(500);
  if (error) throw error;
  return ((data ?? []) as { id: string }[]).map((p) => p.id).filter(Boolean);
}

/** Admin-only: deliver one notification to every member or a single member. */
export async function broadcastNotification(input: {
  title: string;
  message: string;
  category: string;
  audience: Audience;
  email?: string;
}): Promise<number> {
  const title = input.title.trim();
  const message = input.message.trim();
  if (!title) throw new Error("A notification title is required.");
  if (!message) throw new Error("A notification message is required.");
  const ids = await resolveRecipients(input.audience, input.email ?? "");
  if (ids.length === 0) throw new Error("There are no member accounts to notify yet.");
  let sent = 0;
  for (let i = 0; i < ids.length; i += 100) {
    const batch = ids.slice(i, i + 100).map((user_id) => ({
      user_id,
      title,
      message,
      category: input.category,
      is_read: false,
    }));
    const { error } = await sb.from("notifications").insert(batch);
    if (error) throw error;
    sent += batch.length;
  }
  return sent;
}
