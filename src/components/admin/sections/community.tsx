import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminPage, Panel, StatCard, Pill, Notice, Button } from "@/components/admin/ui";
import { countRows, deleteRow, listRows, logActivity, updateRow, type Row } from "@/lib/admin";
import { dateTime, money } from "@/lib/format";
import { readNpcActivity, readNpcSettings, writeNpcSettings, NPC_ROSTER, summariseNpcActivity, type NpcSettings } from "@/lib/npc";
import { buildPostContent, draftFromRow, autoPublish, readAutopublish, writeAutopublish, PUBLISH_LABELS } from "@/lib/publish";
import { readOfficialEntries } from "@/lib/community";
import { writeSetting } from "@/lib/settings";

const NPC_TOGGLES: { key: keyof NpcSettings; label: string; hint: string }[] = [
  { key: "enabled", label: "NPC activity master switch", hint: "Turns every simulated fan action on or off" },
  { key: "reactions", label: "Simulated reactions", hint: "Likes on new releases, tours and posts" },
  { key: "comments", label: "Simulated comments", hint: "Fan comments attached to published items" },
  { key: "shares", label: "Simulated shares", hint: "Share counts attributed to NPC accounts" },
  { key: "orders", label: "Simulated merchandise orders", hint: "Never charges a real payment method" },
  { key: "discussions", label: "Simulated discussions", hint: "Fan threads and tour demand chatter" },
];

const PREVIEW_TABLES = [
  { table: "releases", label: "Music releases" },
  { table: "products", label: "Merchandise" },
  { table: "tour_events", label: "Tour events" },
  { table: "announcements", label: "Announcements" },
];

export function CommunitySection() {
  const queryClient = useQueryClient();
  const [pendingDelete, setPendingDelete] = useState<{ table: string; id: string | number; label: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewTable, setPreviewTable] = useState("releases");

  const posts = useQuery({ queryKey: ["admin-community-posts"], queryFn: () => listRows("posts") });
  const comments = useQuery({ queryKey: ["admin-community-comments"], queryFn: () => listRows("comments") });
  const stats = useQuery({
    queryKey: ["admin-community-stats"],
    queryFn: async () => ({
      posts: await countRows("posts"),
      comments: await countRows("comments"),
      likes: await countRows("likes"),
    }),
  });
  const npcSettings = useQuery({ queryKey: ["npc-settings"], queryFn: readNpcSettings });
  const npcActivity = useQuery({ queryKey: ["npc-activity"], queryFn: readNpcActivity });
  const autopublish = useQuery({ queryKey: ["autopublish"], queryFn: readAutopublish });
  const official = useQuery({ queryKey: ["official-entries"], queryFn: readOfficialEntries });
  const candidates = useQuery({ queryKey: ["publish-candidates", previewTable], queryFn: () => listRows(previewTable) });

  const summary = useMemo(() => summariseNpcActivity(npcActivity.data ?? []), [npcActivity.data]);
  const simulatedOrders = useMemo(
    () => (npcActivity.data ?? []).filter((row) => row.kind === "order").slice(0, 25),
    [npcActivity.data],
  );
  const drafts = useMemo(
    () =>
      (candidates.data ?? [])
        .map((row: Row) => draftFromRow(previewTable, row))
        .filter((draft): draft is NonNullable<typeof draft> => Boolean(draft))
        .slice(0, 12),
    [candidates.data, previewTable],
  );

  async function toggleNpc(key: keyof NpcSettings) {
    const current = npcSettings.data;
    if (!current) return;
    try {
      await writeNpcSettings({ [key]: !current[key] } as Partial<NpcSettings>);
      await queryClient.invalidateQueries({ queryKey: ["npc-settings"] });
      toast.success("Simulation settings saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save simulation settings");
    }
  }

  async function setAutopublish(enabled: boolean) {
    try {
      await writeAutopublish({ enabled });
      await queryClient.invalidateQueries({ queryKey: ["autopublish"] });
      toast.success(enabled ? "Automatic publishing enabled" : "Automatic publishing disabled");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update automatic publishing");
    }
  }

  async function setPostStatus(row: Row, status: string) {
    setBusy(true);
    try {
      await updateRow("posts", row.id, { status });
      await logActivity(`community.post.${status.toLowerCase()}`, { id: row.id });
      await queryClient.invalidateQueries({ queryKey: ["admin-community-posts"] });
      toast.success(`Post marked ${status}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the post");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      await deleteRow(pendingDelete.table, pendingDelete.id);
      await logActivity(`community.${pendingDelete.table}.delete`, { id: pendingDelete.id });
      await queryClient.invalidateQueries({ queryKey: [`admin-community-${pendingDelete.table}`] });
      await queryClient.invalidateQueries({ queryKey: ["admin-community-stats"] });
      toast.success("Deleted");
      setPendingDelete(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this record");
    } finally {
      setBusy(false);
    }
  }

  async function publishDraft(draft: NonNullable<ReturnType<typeof draftFromRow>>) {
    setBusy(true);
    try {
      const result = await autoPublish(draft);
      await queryClient.invalidateQueries({ queryKey: ["official-entries"] });
      toast[result.created ? "success" : "message"](result.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not publish this entry");
    } finally {
      setBusy(false);
    }
  }

  async function clearSimulatedLog() {
    setBusy(true);
    try {
      await writeSetting("npc.activity", []);
      await queryClient.invalidateQueries({ queryKey: ["npc-activity"] });
      toast.success("Simulated activity cleared");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not clear simulated activity");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminPage
      title="Community Management"
      description="Moderate the fan feed, control simulated NPC activity and review automatic publishing."
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Real posts" value={stats.data?.posts ?? "—"} hint="community posts in Supabase" />
        <StatCard label="Real comments" value={stats.data?.comments ?? "—"} hint="comments and replies" />
        <StatCard label="Real likes" value={stats.data?.likes ?? "—"} hint="saved reactions" />
        <StatCard label="Simulated activity" value={summary.activities} hint="NPC events, not real users" tone="warning" />
      </div>

      <Notice title="Simulated activity is kept separate" tone="info">
        NPC reactions, comments and orders are stored as simulated records and never counted as real fan activity,
        real revenue or real stock. Simulated orders never charge a payment method.
      </Notice>

      <Panel title="Automatic publishing" description="Publishing in the dashboard creates the matching feed entry.">
        <div className="flex flex-wrap items-center gap-3">
          <Pill tone={autopublish.data?.enabled === false ? "danger" : "success"}>
            {autopublish.data?.enabled === false ? "Disabled" : "Enabled"}
          </Pill>
          <Button variant="outline" onClick={() => setAutopublish(!(autopublish.data?.enabled ?? true))} disabled={busy}>
            {autopublish.data?.enabled === false ? "Enable automatic publishing" : "Disable automatic publishing"}
          </Button>
        </div>
        <div className="mt-4 space-y-2">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Recent automatic entries</p>
          {(official.data ?? []).slice(0, 6).map((entry) => (
            <div key={entry.postId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2 text-sm">
              <span className="truncate">{entry.title}</span>
              <Pill tone="neutral">{PUBLISH_LABELS[entry.kind as keyof typeof PUBLISH_LABELS] ?? entry.kind}</Pill>
            </div>
          ))}
          {(official.data ?? []).length === 0 && <p className="text-sm text-muted-foreground">No automatic entries yet.</p>}
        </div>
      </Panel>

      <Panel title="Preview before publishing" description="Check the generated feed text, then publish it in one click.">
        <div className="flex flex-wrap gap-2">
          {PREVIEW_TABLES.map((option) => (
            <button
              key={option.table}
              type="button"
              onClick={() => setPreviewTable(option.table)}
              className={`rounded-full border px-3 py-1 text-xs ${previewTable === option.table ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="mt-4 space-y-3">
          {drafts.map((draft) => (
            <div key={`${draft.refType}:${draft.refId}`} className="rounded-lg border border-border/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">{draft.title}</p>
                <Button size="sm" onClick={() => publishDraft(draft)} disabled={busy}>
                  Publish to feed
                </Button>
              </div>
              <p className="mt-2 whitespace-pre-line text-xs text-muted-foreground">{buildPostContent(draft)}</p>
            </div>
          ))}
          {drafts.length === 0 && <p className="text-sm text-muted-foreground">Nothing to preview in this section yet.</p>}
        </div>
      </Panel>

      <Panel title="NPC fan controls" description="Turn simulated fan activity on or off per behaviour.">
        <div className="grid gap-2 sm:grid-cols-2">
          {NPC_TOGGLES.map((toggle) => {
            const on = npcSettings.data?.[toggle.key] ?? true;
            return (
              <button
                key={toggle.key}
                type="button"
                onClick={() => toggleNpc(toggle.key)}
                className="flex items-start justify-between gap-3 rounded-lg border border-border/60 px-3 py-2 text-left"
              >
                <span>
                  <span className="block text-sm font-medium">{toggle.label}</span>
                  <span className="block text-xs text-muted-foreground">{toggle.hint}</span>
                </span>
                <Pill tone={on ? "success" : "danger"}>{on ? "On" : "Off"}</Pill>
              </button>
            );
          })}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <StatCard label="Simulated likes" value={summary.simulatedLikes} tone="warning" />
          <StatCard label="Simulated shares" value={summary.simulatedShares} tone="warning" />
          <StatCard label="Simulated orders" value={summary.simulatedOrders} tone="warning" />
          <StatCard label="Simulated order value" value={money(summary.simulatedOrderValue)} hint="not real revenue" tone="warning" />
        </div>
      </Panel>

      <Panel title="NPC accounts" description="Simulated fan personas used for automated activity.">
        <div className="grid gap-2 sm:grid-cols-2">
          {NPC_ROSTER.map((npc) => (
            <div key={npc.id} className="rounded-lg border border-border/60 px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">@{npc.username}</p>
                <Pill tone="warning">Simulated</Pill>
              </div>
              <p className="text-xs text-muted-foreground">{npc.displayName} · {npc.personality}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        title="Simulated orders"
        description="Kept apart from real merchandise orders."
        actions={<Button variant="outline" onClick={clearSimulatedLog} disabled={busy}>Clear simulated log</Button>}
      >
        <div className="space-y-2">
          {simulatedOrders.map((order) => (
            <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2 text-sm">
              <span className="truncate">{order.label}</span>
              <span className="text-xs text-muted-foreground">{dateTime(order.createdAt)}</span>
              <Pill tone="warning">{money(order.orderValue ?? 0)} simulated</Pill>
            </div>
          ))}
          {simulatedOrders.length === 0 && <p className="text-sm text-muted-foreground">No simulated orders yet.</p>}
        </div>
      </Panel>

      <Panel title="Post moderation" description="Publish, hide or delete community posts.">
        <div className="space-y-2">
          {(posts.data ?? []).slice(0, 40).map((post: Row) => (
            <div key={post.id} className="rounded-lg border border-border/60 px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="max-w-xl truncate text-sm">{post.content}</p>
                <div className="flex items-center gap-2">
                  <Pill tone={post.status === "Published" ? "success" : "neutral"}>{post.status ?? "Published"}</Pill>
                  <Button size="sm" variant="outline" onClick={() => setPostStatus(post, "Published")} disabled={busy}>
                    Publish
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setPostStatus(post, "Hidden")} disabled={busy}>
                    Hide
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setPendingDelete({ table: "posts", id: post.id, label: post.content ?? "post" })}
                    disabled={busy}
                  >
                    Delete
                  </Button>
                </div>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{dateTime(post.created_at)}</p>
            </div>
          ))}
          {(posts.data ?? []).length === 0 && <p className="text-sm text-muted-foreground">No community posts yet.</p>}
        </div>
      </Panel>

      <Panel title="Comment moderation" description="Remove comments or replies that break the rules.">
        <div className="space-y-2">
          {(comments.data ?? []).slice(0, 40).map((comment: Row) => (
            <div key={comment.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm">{comment.content}</p>
                <p className="text-xs text-muted-foreground">
                  {dateTime(comment.created_at)}
                  {comment.parent_id ? " · reply" : ""}
                </p>
              </div>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setPendingDelete({ table: "comments", id: comment.id, label: comment.content ?? "comment" })}
                disabled={busy}
              >
                Delete
              </Button>
            </div>
          ))}
          {(comments.data ?? []).length === 0 && <p className="text-sm text-muted-foreground">No comments yet.</p>}
        </div>
      </Panel>

      {pendingDelete && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-5">
            <h3 className="text-lg font-semibold">Delete this {pendingDelete.table === "posts" ? "post" : "comment"}?</h3>
            <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{pendingDelete.label}</p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPendingDelete(null)} disabled={busy}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDelete} disabled={busy}>
                Delete permanently
              </Button>
            </div>
          </div>
        </div>
      )}
    </AdminPage>
  );
}
