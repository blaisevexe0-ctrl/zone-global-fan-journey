import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge, Container, Empty, Loading, PageHeader } from "@/components/site/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useIsAdmin, useUser } from "@/lib/auth";
import { sb } from "@/lib/db";
import { q, type Row } from "@/lib/queries";
import { AGENCY_NAME, agencyAuthorColumns, isOfficialAuthor, resolveAuthor } from "@/lib/attribution";
import { dateOnly } from "@/lib/format";
import { meta } from "@/lib/seo";
import {
  PROMOTION_KINDS,
  PROMOTION_STATUSES,
  allPromotionsQuery,
  deletePromotion,
  isPromotionLive,
  promotionsTableMissing,
  savePromotion,
  type Promotion,
  type PromotionDraft,
} from "@/lib/promotions";

export const Route = createFileRoute("/admin")({
  head: () => meta("Admin", "Admin — ZONÉ Official"),
  component: AdminDashboard,
});

/** The four official ZONÉ BOY members and the addresses that must hold their logins. */
const OFFICIAL_MEMBERS = [
  { name: "SEOHA", email: "seoha.zoneboy@gmail.com" },
  { name: "JUN", email: "jun.zoneboy@gmail.com" },
  { name: "RYU", email: "ryu.zoneboy@gmail.com" },
  { name: "RAON", email: "raon.zoneboy@gmail.com" },
] as const;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const field = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";
const label = "text-xs font-semibold uppercase tracking-widest text-muted-foreground";

const announcementsAllQuery = queryOptions({
  queryKey: ["admin", "announcements"],
  queryFn: () => q<Row[]>(sb.from("Announcement").select("*").order("created_at", { ascending: false })),
});
const artistsAllQuery = queryOptions({
  queryKey: ["admin", "artists"],
  queryFn: () => q<Row[]>(sb.from("artists").select("*").order("sort_order")),
});
const artistLinksQuery = queryOptions({
  queryKey: ["admin", "artist-accounts"],
  queryFn: () => q<Row[]>(sb.from("artist_accounts").select("*")),
});

type PanelId = "announcements" | "promotions" | "artists";

const PANELS: { id: PanelId; label: string }[] = [
  { id: "announcements", label: "Announcements" },
  { id: "promotions", label: "Promotions" },
  { id: "artists", label: "Artist accounts" },
];

function AdminDashboard() {
  const { data: user, isLoading: userLoading } = useUser();
  const { data: isAdmin = false, isLoading: adminLoading } = useIsAdmin();
  const [panel, setPanel] = useState<PanelId>("announcements");

  if (userLoading || (user && adminLoading)) {
    return (
      <Container>
        <Loading label="Checking your administrator access" />
      </Container>
    );
  }

  if (!user) {
    return (
      <>
        <PageHeader eyebrow="ZONÉ" title="Admin" />
        <Container>
          <Empty
            title="Sign in to continue"
            body="The admin area is only available to CM ENTERTAINMENT administrator accounts."
            action={
              <Button asChild>
                <Link to="/auth">Sign in</Link>
              </Button>
            }
          />
        </Container>
      </>
    );
  }

  if (!isAdmin) {
    return (
      <>
        <PageHeader eyebrow="ZONÉ" title="Admin" />
        <Container>
          <Empty
            title="This account is not an administrator"
            body="Sign in with the CM ENTERTAINMENT administrator account to manage announcements, promotions and artist accounts."
            action={
              <Button asChild variant="outline">
                <Link to="/">Back home</Link>
              </Button>
            }
          />
        </Container>
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow="CM ENTERTAINMENT" title="Admin" subtitle="Publish official announcements, run promotions and link the four artist accounts." />
      <Container>
        <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
          {PANELS.map((item) => (
            <Button
              key={item.id}
              role="tab"
              aria-selected={panel === item.id}
              variant={panel === item.id ? "default" : "outline"}
              onClick={() => setPanel(item.id)}
              data-testid={`admin-tab-${item.id}`}
            >
              {item.label}
            </Button>
          ))}
        </div>

        {panel === "announcements" && <AnnouncementsPanel userId={user.id} />}
        {panel === "promotions" && <PromotionsPanel userId={user.id} />}
        {panel === "artists" && <ArtistsPanel />}
      </Container>
    </>
  );
}

/* ------------------------------------------------------------------ *
 * Announcements — the publisher stored is always the signed-in admin.
 * ------------------------------------------------------------------ */

function AnnouncementsPanel({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const list = useQuery(announcementsAllQuery);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Notice");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [status, setStatus] = useState<"Published" | "Draft">("Published");

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "announcements"] });
    void queryClient.invalidateQueries({ queryKey: ["announcements"] });
  };

  const publish = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error("Give the announcement a title.");
      if (!content.trim()) throw new Error("Write the announcement content.");
      const rows = await q<Row[]>(
        sb
          .from("Announcement")
          .insert({
            title: title.trim(),
            content: content.trim(),
            category: category.trim() || "Notice",
            image_url: imageUrl.trim() || null,
            Status: status,
            published_at: status === "Published" ? new Date().toISOString() : null,
            // The real publisher is stored, never guessed by the reader.
            ...agencyAuthorColumns(userId, AGENCY_NAME),
          })
          .select("*"),
      );
      if (!rows.length) throw new Error("The announcement was not created. Check your administrator access.");
      return rows[0];
    },
    onSuccess: () => {
      toast.success(status === "Published" ? "Announcement published" : "Draft saved");
      setTitle("");
      setContent("");
      setImageUrl("");
      refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const setRowStatus = useMutation({
    mutationFn: async ({ id, next }: { id: string; next: string }) => {
      const { error } = await sb
        .from("Announcement")
        .update({ Status: next, published_at: next === "Published" ? new Date().toISOString() : null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Announcement updated");
      refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from("Announcement").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Announcement deleted");
      refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const rows = list.data ?? [];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form
        className="space-y-4 rounded-lg border border-border bg-card p-6"
        data-testid="announcement-form"
        onSubmit={(event) => {
          event.preventDefault();
          publish.mutate();
        }}
      >
        <h2 className="font-display text-lg font-bold uppercase">New announcement</h2>
        <p className="text-xs text-muted-foreground">Published as {AGENCY_NAME} under your signed-in account.</p>
        <div>
          <label className={label} htmlFor="ann-title">Title</label>
          <Input id="ann-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="World tour ticketing update" />
        </div>
        <div>
          <label className={label} htmlFor="ann-category">Category</label>
          <Input id="ann-category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Notice" />
        </div>
        <div>
          <label className={label} htmlFor="ann-content">Announcement</label>
          <Textarea id="ann-content" rows={6} value={content} onChange={(e) => setContent(e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="ann-image">Image URL</label>
          <Input id="ann-image" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://…" />
        </div>
        <div>
          <label className={label} htmlFor="ann-status">Status</label>
          <select id="ann-status" className={field} value={status} onChange={(e) => setStatus(e.target.value as "Published" | "Draft")}>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
          </select>
        </div>
        <Button type="submit" disabled={publish.isPending} data-testid="announcement-publish">
          {publish.isPending ? "Saving…" : status === "Published" ? "Publish announcement" : "Save draft"}
        </Button>
      </form>

      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold uppercase">Existing announcements</h2>
        {list.isLoading && <Loading label="Loading announcements" />}
        {list.error && <Empty title="Announcements could not be loaded" body={(list.error as Error).message} />}
        {!list.isLoading && !list.error && !rows.length && <Empty title="No announcements yet" body="Publish the first one from the form." />}
        <div className="space-y-3" data-testid="announcement-list">
          {rows.map((row) => {
            const author = resolveAuthor(row);
            const rowStatus = String(row["Status"] ?? "Draft");
            return (
              <article key={String(row["id"])} className="rounded-lg border border-border bg-card p-4">
                <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground">
                  <span>{row["category"] ?? "Notice"}</span>
                  <span>·</span>
                  <span>{dateOnly(row["published_at"] ?? row["created_at"])}</span>
                  <Badge tone={rowStatus === "Published" ? "open" : "soon"}>{rowStatus}</Badge>
                </div>
                <p className="mt-2 font-display font-bold uppercase">{row["title"]}</p>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{row["content"]}</p>
                <p className="mt-2 text-xs text-muted-foreground" data-testid="announcement-author">
                  Published by <span className="font-semibold text-foreground">{author.name}</span>
                  {isOfficialAuthor(author) && <span className="ml-1 text-primary">✓ official</span>}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setRowStatus.mutate({ id: String(row["id"]), next: rowStatus === "Published" ? "Draft" : "Published" })}>
                    {rowStatus === "Published" ? "Unpublish" : "Publish"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove.mutate(String(row["id"]))}>
                    Delete
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Promotions
 * ------------------------------------------------------------------ */

const blankPromotion = (): PromotionDraft => ({
  title: "",
  subtitle: "",
  description: "",
  kind: "campaign",
  badge: "",
  image_url: "",
  link_url: "",
  cta_label: "",
  status: "draft",
  priority: 0,
  starts_at: "",
  ends_at: "",
});

const toLocalInput = (value: string | null | undefined) => (value ? value.slice(0, 16) : "");

function PromotionsPanel({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const list = useQuery(allPromotionsQuery);
  const [draft, setDraft] = useState<PromotionDraft>(blankPromotion);
  const [editingId, setEditingId] = useState<string | null>(null);

  const set = <K extends keyof PromotionDraft>(key: K, value: PromotionDraft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["promotions"] });
  };

  const save = useMutation({
    mutationFn: () => savePromotion(draft, { id: editingId, createdBy: userId }),
    onSuccess: () => {
      toast.success(editingId ? "Promotion updated" : "Promotion created");
      setDraft(blankPromotion());
      setEditingId(null);
      refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deletePromotion(id),
    onSuccess: () => {
      toast.success("Promotion deleted");
      refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const startEdit = (promotion: Promotion) => {
    setEditingId(promotion.id);
    setDraft({
      title: promotion.title,
      subtitle: promotion.subtitle ?? "",
      description: promotion.description ?? "",
      kind: promotion.kind,
      badge: promotion.badge ?? "",
      image_url: promotion.image_url ?? "",
      link_url: promotion.link_url ?? "",
      cta_label: promotion.cta_label ?? "",
      status: promotion.status,
      priority: promotion.priority,
      starts_at: toLocalInput(promotion.starts_at),
      ends_at: toLocalInput(promotion.ends_at),
    });
  };

  if (list.error && promotionsTableMissing(list.error)) {
    return (
      <Empty
        title="Promotions table not created yet"
        body="Run supabase/migrations/20261129130000_promotions_system.sql in the Supabase SQL editor, then reload this page to manage promotions."
      />
    );
  }

  const rows = list.data ?? [];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" data-testid="admin-panel-promotions">
      <form
        className="space-y-4 rounded-lg border border-border bg-card p-6"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <h2 className="font-display text-lg font-bold uppercase">{editingId ? "Edit promotion" : "New promotion"}</h2>
        <div>
          <label className={label} htmlFor="promo-title">Title</label>
          <Input id="promo-title" value={draft.title} onChange={(e) => set("title", e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="promo-subtitle">Subtitle</label>
          <Input id="promo-subtitle" value={draft.subtitle ?? ""} onChange={(e) => set("subtitle", e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="promo-description">Description</label>
          <Textarea id="promo-description" rows={4} value={draft.description ?? ""} onChange={(e) => set("description", e.target.value)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="promo-kind">Type</label>
            <select id="promo-kind" className={field} value={draft.kind} onChange={(e) => set("kind", e.target.value)}>
              {PROMOTION_KINDS.map((kind) => (
                <option key={kind} value={kind}>{kind}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label} htmlFor="promo-badge">Badge</label>
            <Input id="promo-badge" value={draft.badge ?? ""} onChange={(e) => set("badge", e.target.value)} placeholder="Limited" />
          </div>
          <div>
            <label className={label} htmlFor="promo-priority">Display order</label>
            <Input id="promo-priority" type="number" min={0} value={String(draft.priority ?? 0)} onChange={(e) => set("priority", e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="promo-status">Status</label>
            <select id="promo-status" className={field} value={draft.status} onChange={(e) => set("status", e.target.value as PromotionDraft["status"])}>
              {PROMOTION_STATUSES.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label} htmlFor="promo-starts">Starts</label>
            <Input id="promo-starts" type="datetime-local" value={draft.starts_at ?? ""} onChange={(e) => set("starts_at", e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="promo-ends">Ends</label>
            <Input id="promo-ends" type="datetime-local" value={draft.ends_at ?? ""} onChange={(e) => set("ends_at", e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="promo-image">Image URL</label>
            <Input id="promo-image" value={draft.image_url ?? ""} onChange={(e) => set("image_url", e.target.value)} placeholder="https://…" />
          </div>
          <div>
            <label className={label} htmlFor="promo-link">Link</label>
            <Input id="promo-link" value={draft.link_url ?? ""} onChange={(e) => set("link_url", e.target.value)} placeholder="/world-tour" />
          </div>
          <div>
            <label className={label} htmlFor="promo-cta">Button label</label>
            <Input id="promo-cta" value={draft.cta_label ?? ""} onChange={(e) => set("cta_label", e.target.value)} placeholder="Get tickets" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={save.isPending} data-testid="promotion-save">
            {save.isPending ? "Saving…" : editingId ? "Save changes" : "Create promotion"}
          </Button>
          {editingId && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEditingId(null);
                setDraft(blankPromotion());
              }}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>

      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold uppercase">All promotions</h2>
        {list.isLoading && <Loading label="Loading promotions" />}
        {!list.isLoading && !rows.length && <Empty title="No promotions yet" body="Create the first campaign from the form." />}
        <div className="space-y-3" data-testid="promotion-admin-list">
          {rows.map((promotion) => (
            <article key={promotion.id} className="rounded-lg border border-border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground">
                <span>{promotion.kind}</span>
                <span>·</span>
                <span>{promotion.priority}</span>
                <Badge tone={isPromotionLive(promotion) ? "open" : promotion.status === "published" ? "soon" : "default"}>{promotion.status}</Badge>
                {isPromotionLive(promotion) && <span className="text-primary">live</span>}
              </div>
              <p className="mt-2 font-display font-bold uppercase">{promotion.title}</p>
              {promotion.subtitle && <p className="text-sm text-muted-foreground">{promotion.subtitle}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => startEdit(promotion)}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => remove.mutate(promotion.id)}>Delete</Button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Artist accounts — link an auth user to one of the four artist rows.
 * ------------------------------------------------------------------ */

function ArtistsPanel() {
  const queryClient = useQueryClient();
  const artists = useQuery(artistsAllQuery);
  const links = useQuery(artistLinksQuery);
  const [userId, setUserId] = useState("");
  const [artistId, setArtistId] = useState("");

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "artist-accounts"] });
    void queryClient.invalidateQueries({ queryKey: ["artist-identity"] });
    void queryClient.invalidateQueries({ queryKey: ["official-artists"] });
  };

  const link = useMutation({
    mutationFn: async () => {
      const id = userId.trim();
      if (!UUID_RE.test(id)) throw new Error("Paste the user's UUID from Supabase Authentication → Users.");
      if (!artistId) throw new Error("Choose which artist this account belongs to.");
      const { error } = await sb.from("artist_accounts").insert({ user_id: id, artist_id: Number(artistId) });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Artist account linked");
      setUserId("");
      setArtistId("");
      refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const unlink = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sb.from("artist_accounts").delete().eq("user_id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Artist account unlinked");
      refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (links.error) {
    const missing = (links.error as { code?: string }).code === "PGRST205" || (links.error as { code?: string }).code === "42P01";
    return (
      <Empty
        title={missing ? "Artist accounts table not created yet" : "Artist accounts could not be loaded"}
        body={
          missing
            ? "Run supabase/migrations/20261129120000_artist_accounts_author_attribution.sql first, then reload this page to link SEOHA, JUN, RYU and RAON."
            : (links.error as Error).message
        }
      />
    );
  }

  const artistRows = artists.data ?? [];
  const linkRows = links.data ?? [];
  const artistName = (id: unknown) => {
    const row = artistRows.find((a) => String(a["id"]) === String(id));
    return row ? String(row["stage_name"] || row["name"]) : `Artist #${String(id)}`;
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" data-testid="admin-panel-artists">
      <div className="space-y-4">
        <form
          className="space-y-4 rounded-lg border border-border bg-card p-6"
          onSubmit={(event) => {
            event.preventDefault();
            link.mutate();
          }}
        >
          <h2 className="font-display text-lg font-bold uppercase">Link an artist account</h2>
          <p className="text-xs text-muted-foreground">
            Create the login in Supabase Authentication first, copy its User UID, then link it here. Each artist row can hold exactly one account.
          </p>
          <div>
            <label className={label} htmlFor="link-user">Auth user UID</label>
            <Input id="link-user" value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="00000000-0000-0000-0000-000000000000" />
          </div>
          <div>
            <label className={label} htmlFor="link-artist">Artist</label>
            <select id="link-artist" className={field} value={artistId} onChange={(e) => setArtistId(e.target.value)}>
              <option value="">Choose an artist…</option>
              {artistRows.map((row) => (
                <option key={String(row["id"])} value={String(row["id"])}>
                  {String(row["stage_name"] || row["name"])}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" disabled={link.isPending} data-testid="artist-link-save">
            {link.isPending ? "Linking…" : "Link account"}
          </Button>
        </form>

        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="font-display text-sm font-bold uppercase">Official members</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {OFFICIAL_MEMBERS.map((member) => {
              const row = artistRows.find((a) => `${a["stage_name"] ?? ""} ${a["name"] ?? ""}`.toUpperCase().includes(member.name));
              const linked = row ? linkRows.find((l) => String(l["artist_id"]) === String(row["id"])) : null;
              return (
                <li key={member.name} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="font-semibold">{member.name}</span>
                    <span className="ml-2 text-xs text-muted-foreground">{member.email}</span>
                  </span>
                  <Badge tone={linked ? "open" : "soon"}>{linked ? "linked" : row ? "not linked" : "artist row missing"}</Badge>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold uppercase">Current links</h2>
        {links.isLoading && <Loading label="Loading artist accounts" />}
        {!links.isLoading && !linkRows.length && <Empty title="No artist accounts linked yet" body="Link each artist's auth user from the form." />}
        <div className="space-y-3" data-testid="artist-link-list">
          {linkRows.map((row) => (
            <article key={String(row["user_id"])} className="rounded-lg border border-border bg-card p-4">
              <p className="font-display font-bold uppercase">{artistName(row["artist_id"])}</p>
              <p className="mt-1 break-all text-xs text-muted-foreground">{String(row["user_id"])}</p>
              <Button size="sm" variant="ghost" className="mt-3" onClick={() => unlink.mutate(String(row["user_id"]))}>
                Unlink
              </Button>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
