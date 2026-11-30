import { useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Container, Empty, Loading, PageHeader } from "@/components/site/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useIsAdmin, useUser } from "@/lib/auth";
import { errMsg, sb } from "@/lib/db";
import { adminFormValues, mergeHomepagePayload, serializeAdminFields, type AdminField } from "@/lib/admin-form";

type Resource = { table: string; label: string; title: string; fields: AdminField[] };

const resources: Resource[] = [
  { table: "Announcement", label: "Announcements", title: "title", fields: [
    { key: "title", label: "Title", required: true }, { key: "content", label: "Announcement", type: "textarea" },
    { key: "category", label: "Category" }, { key: "image_url", label: "Image URL" },
    { key: "Status", label: "Status", type: "select", options: ["Draft", "Published", "Archived"] },
    { key: "published_at", label: "Publish date and time", type: "datetime-local" },
  ] },
  { table: "artists", label: "Artists & members", title: "stage_name", fields: [
    { key: "name", label: "Full name", required: true }, { key: "stage_name", label: "Stage name" },
    { key: "position", label: "Position" }, { key: "birthday", label: "Birthday" }, { key: "debut_date", label: "Debut date", type: "date" },
    { key: "kind", label: "Artist type", type: "select", options: ["member", "group", "artist"] },
    { key: "description", label: "Biography", type: "textarea" }, { key: "profile_image", label: "Profile image URL" },
    { key: "cover_image", label: "Cover image URL" }, { key: "slug", label: "Profile URL slug" },
    { key: "socials", label: "Social links (JSON)", type: "json" }, { key: "gallery", label: "Gallery URLs (JSON)", type: "json" },
    { key: "sort_order", label: "Display order", type: "number" },
    { key: "Status", label: "Status", type: "select", options: ["Draft", "Published", "Archived"] },
  ] },
  { table: "releases", label: "Music releases", title: "title", fields: [
    { key: "title", label: "Title", required: true }, { key: "release_type", label: "Release type", type: "select", options: ["Single", "Mini Album", "Album", "OST", "Other"] },
    { key: "artist_id", label: "Artist ID", type: "number" }, { key: "release_date", label: "Release date", type: "date" },
    { key: "cover_url", label: "Cover image URL" }, { key: "description", label: "Description", type: "textarea" },
    { key: "tracklist", label: "Tracklist (JSON)", type: "json" }, { key: "streaming_links", label: "Streaming links (JSON)", type: "json" },
    { key: "mv_url", label: "Music video URL" }, { key: "credits", label: "Credits", type: "textarea" },
    { key: "status", label: "Status", type: "select", options: ["Draft", "Published", "Archived"] },
  ] },
  { table: "products", label: "Products", title: "name", fields: [
    { key: "name", label: "Product name", required: true }, { key: "description", label: "Description", type: "textarea" },
    { key: "category", label: "Category" }, { key: "image_url", label: "Image URL" },
    { key: "price", label: "Price", type: "number", required: true }, { key: "currency", label: "Currency", type: "select", options: ["PHP", "USD", "KRW", "JPY"] },
    { key: "stock", label: "Stock quantity", type: "number" }, { key: "availability", label: "Availability", type: "select", options: ["Available", "Coming Soon", "Pre-order", "Sold Out", "Unpublished"] },
    { key: "published", label: "Published", type: "boolean" }, { key: "variants", label: "Variants (JSON)", type: "json" },
    { key: "gallery", label: "Gallery URLs (JSON)", type: "json" }, { key: "artist_id", label: "Artist ID", type: "number" },
    { key: "release_date", label: "Release date", type: "date" }, { key: "preorder_start", label: "Pre-order opens", type: "datetime-local" },
    { key: "preorder_end", label: "Pre-order closes", type: "datetime-local" },
  ] },
  { table: "tour_events", label: "Events", title: "event_name", fields: [
    { key: "event_name", label: "Event name", required: true }, { key: "country", label: "Country", required: true },
    { key: "city", label: "City", required: true }, { key: "venue", label: "Venue", required: true },
    { key: "event_date", label: "Event date and time", type: "datetime-local", required: true }, { key: "slug", label: "URL slug" },
    { key: "general_sale_start", label: "General sale starts", type: "datetime-local" }, { key: "presale_start", label: "Presale starts", type: "datetime-local" },
    { key: "sale_end", label: "Sale ends", type: "datetime-local" }, { key: "seat_data", label: "Seat data (JSON)", type: "json" },
    { key: "status", label: "Status", type: "select", options: ["Draft", "Upcoming", "General Sale Open", "Presale Open", "Sales Paused", "Sales Closed", "Completed", "Cancelled", "Unpublished"] },
    { key: "payload", label: "Event settings (JSON)", type: "json" },
  ] },
];

const HOME_FIELDS: AdminField[] = [
  { key: "heroTitle", label: "Hero title" }, { key: "heroSubtitle", label: "Hero subtitle" },
  { key: "heroCta", label: "Hero button label" }, { key: "heroImage", label: "Hero image URL" },
  { key: "companyIntro", label: "Company introduction", type: "textarea" },
  { key: "membershipPromo", label: "Membership promotion", type: "textarea" },
  { key: "showSections", label: "Homepage section visibility (JSON)", type: "json" },
  { key: "socials", label: "Social links (JSON)", type: "json" },
];

const RESOURCE_DEFAULTS: Record<string, Record<string, unknown>> = {
  Announcement: { Status: "Draft", category: "Notice" },
  artists: { Status: "Draft", kind: "member", sort_order: 0, socials: {}, gallery: [] },
  releases: { status: "Draft", release_type: "Single", tracklist: [], streaming_links: {} },
  products: { published: false, currency: "PHP", availability: "Available", variants: [], gallery: [] },
  tour_events: { status: "Draft", payload: {}, seat_data: [] },
};

export function AdminDashboard() {
  const user = useUser();
  const admin = useIsAdmin();
  const queryClient = useQueryClient();
  const [section, setSection] = useState("Announcement");
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [creating, setCreating] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const homeMode = section === "home";
  const resource = resources.find((item) => item.table === section)!;
  const fields = homeMode ? HOME_FIELDS : resource.fields;
  const listQuery = useQuery({
    queryKey: ["admin", section],
    enabled: !!admin.data && !homeMode,
    queryFn: async () => {
      const { data, error } = await sb.from(resource.table).select("*").order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as Record<string, unknown>[];
    },
  });
  const homeQuery = useQuery({
    queryKey: ["admin", "home"],
    enabled: !!admin.data && homeMode,
    queryFn: async () => {
      const { data, error } = await sb.from("site_settings").select("payload").eq("key", "home").maybeSingle();
      if (error) throw error;
      return (data?.payload ?? {}) as Record<string, unknown>;
    },
  });
  const rolesQuery = useQuery({
    queryKey: ["admin", "roles", user.data?.id],
    enabled: !!admin.data && !!user.data?.id,
    queryFn: async () => {
      const { data, error } = await sb.from("user_roles").select("role").eq("user_id", user.data!.id);
      if (error) throw error;
      return (data ?? []).map((row: { role: string }) => row.role);
    },
  });

  const rows = useMemo(() => (listQuery.data ?? []).filter((row) => {
    const needle = search.trim().toLowerCase();
    return !needle || String(row[resource.title] ?? row["name"] ?? "").toLowerCase().includes(needle);
  }), [listQuery.data, resource.title, search]);

  function chooseSection(value: string) {
    setSection(value);
    setEditing(null);
    setCreating(false);
    setValues({});
    setSearch("");
  }
  function startCreate() {
    setEditing(null);
    setCreating(true);
    setValues(adminFormValues(fields, {}, RESOURCE_DEFAULTS[section]));
  }
  function startEdit(row: Record<string, unknown>) {
    setEditing(row);
    setCreating(false);
    setValues(adminFormValues(fields, row));
  }
  function cancelEdit() {
    setEditing(null);
    setCreating(false);
    setValues({});
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const payload = serializeAdminFields(fields, values, { omitEmpty: creating });
      if (homeMode) {
        const existing = (homeQuery.data ?? {}) as Record<string, unknown>;
        const mergedPayload = mergeHomepagePayload(existing, payload);
        const { data, error } = await sb.from("site_settings").update({ payload: mergedPayload }).eq("key", "home").select("key").maybeSingle();
        if (error) throw error;
        if (!data) throw new Error("Homepage settings were not found; no record was created or replaced.");
        await queryClient.invalidateQueries({ queryKey: ["site", "home"] });
        await queryClient.invalidateQueries({ queryKey: ["admin", "home"] });
      } else if (editing) {
        const { data, error } = await sb.from(resource.table).update(payload).eq("id", editing["id"]).select("id").maybeSingle();
        if (error) throw error;
        if (!data) throw new Error("No record was updated. It may have changed or your database permissions may have denied the update.");
        await queryClient.invalidateQueries({ queryKey: ["admin", section] });
        await queryClient.invalidateQueries();
      } else {
        if (!creating || !["Announcement", "artists", "releases", "products", "tour_events"].includes(resource.table)) throw new Error("Creating this record type is not enabled.");
        if (resource.table === "Announcement" && payload["Status"] === "Published" && !payload["published_at"]) payload["published_at"] = new Date().toISOString();
        const { data, error } = await sb.from(resource.table).insert(payload).select("id").single();
        if (error) throw error;
        if (!data) throw new Error("The database did not confirm that a record was created.");
        await queryClient.invalidateQueries({ queryKey: ["admin", section] });
        await queryClient.invalidateQueries();
      }
      toast.success(homeMode ? "Homepage content saved." : editing ? "Changes saved." : "Record created.");
      cancelEdit();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  }

  if (user.isLoading || admin.isLoading) return <><PageHeader eyebrow="CM ENTERTAINMENT" title="Admin dashboard" /><Container><Loading /></Container></>;
  if (!user.data) return <><PageHeader eyebrow="CM ENTERTAINMENT" title="Admin dashboard" /><Container><Empty title="Sign in required" body="Sign in with an authorized administrator account to continue." action={<Button asChild><Link to="/auth">Sign in</Link></Button>} /></Container></>;
  if (admin.isError) return <><PageHeader eyebrow="CM ENTERTAINMENT" title="Admin dashboard" /><Container><Empty title="Could not verify administrator access" body={errMsg(admin.error)} /></Container></>;
  if (!admin.data) return <><PageHeader eyebrow="CM ENTERTAINMENT" title="Admin dashboard" /><Container><Empty title="Administrator access required" body="This account does not have an administrator role." /></Container></>;

  const adminRole = rolesQuery.data?.includes("super_admin") ? "Super Admin" : rolesQuery.data?.includes("admin") ? "Admin" : "Administrator";
  return <>
    <PageHeader eyebrow="CM ENTERTAINMENT" title="Admin dashboard" subtitle={`Signed-in role: ${adminRole}. Database row-level security remains the authority for each operation.`} />
    <Container>
      {rolesQuery.isError && <p role="status" className="mb-4 text-sm text-muted-foreground">Could not load the role label; admin access was confirmed by the existing authorization check.</p>}
      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Admin sections">
        {resources.map((item) => <Button key={item.table} type="button" size="sm" variant={section === item.table ? "default" : "outline"} role="tab" aria-selected={section === item.table} onClick={() => chooseSection(item.table)}>{item.label}</Button>)}
        <Button type="button" size="sm" variant={homeMode ? "default" : "outline"} role="tab" aria-selected={homeMode} onClick={() => chooseSection("home")}>Homepage</Button>
      </div>

      {homeMode ? <>
        <div className="mb-5"><h2 className="text-xl font-bold uppercase">Homepage content</h2><p className="mt-1 text-sm text-muted-foreground">Updates the existing home settings record and keeps other settings keys in its payload intact.</p></div>
        {homeQuery.isLoading ? <Loading /> : homeQuery.isError ? <Empty title="Could not load homepage settings" body={errMsg(homeQuery.error)} /> : !editing ? <Button type="button" onClick={() => startEdit({ key: "home", ...(homeQuery.data ?? {}) })}>Edit homepage content</Button> : null}
      </> : <>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-bold uppercase">{resource.label}</h2><p className="mt-1 text-sm text-muted-foreground">Showing up to 100 existing records. Unpublish or archive content instead of deleting it.</p></div>{!editing && !creating && <Button type="button" onClick={startCreate}>Create {resource.label.toLowerCase().replace(/s$/, "")}</Button>}</div>
        {!editing && !creating && <Input aria-label={`Search ${resource.label}`} placeholder={`Search ${resource.label.toLowerCase()}`} value={search} onChange={(event) => setSearch(event.target.value)} className="mb-5 max-w-sm" />}
        {listQuery.isLoading ? <Loading /> : listQuery.isError ? <Empty title="Could not load records" body={errMsg(listQuery.error)} /> : rows.length === 0 && !editing && !creating ? <Empty title={search ? "No matching records" : "No records yet"} body={search ? "Try a different search." : "Create a record to get started."} /> : !editing && !creating && <div className="overflow-x-auto rounded-lg border border-border"><table className="w-full text-left text-sm"><thead className="bg-card text-xs uppercase tracking-wider text-muted-foreground"><tr><th className="p-3">Record</th><th className="p-3">Status</th><th className="p-3">Updated</th><th className="p-3">Action</th></tr></thead><tbody>{rows.map((row) => <tr key={String(row["id"])} className="border-t border-border"><td className="max-w-xs truncate p-3 font-medium">{String(row[resource.title] ?? row["name"] ?? row["id"] ?? "Untitled")}</td><td className="p-3 text-muted-foreground">{String(row["Status"] ?? row["status"] ?? (row["published"] === true ? "Published" : "—"))}</td><td className="p-3 text-muted-foreground">{String(row["updated_at"] ?? row["created_at"] ?? "—")}</td><td className="p-3"><Button type="button" size="sm" variant="outline" onClick={() => startEdit(row)}>Edit</Button></td></tr>)}</tbody></table></div>}
      </>}

      {(editing || creating) && <form onSubmit={save} className="mt-6 max-w-3xl space-y-4 rounded-lg border border-border bg-card p-5">
        <div><h3 className="font-display font-bold uppercase">{homeMode ? "Edit homepage" : editing ? `Edit ${String(editing[resource.title] ?? "record")}` : `Create ${resource.label.toLowerCase().replace(/s$/, "")}`}</h3><p className="mt-1 text-xs text-muted-foreground">Changes use the signed-in Supabase session and remain subject to row-level security.</p></div>
        {fields.map((field) => <div key={field.key} className="space-y-2"><Label htmlFor={`admin-${field.key}`}>{field.label}{field.required ? " *" : ""}</Label>
          {field.type === "textarea" || field.type === "json" ? <Textarea id={`admin-${field.key}`} required={field.required} rows={field.type === "json" ? 6 : 4} value={values[field.key] ?? ""} onChange={(event) => setValues((old) => ({ ...old, [field.key]: event.target.value }))} /> : field.type === "select" ? <select id={`admin-${field.key}`} required={field.required} value={values[field.key] ?? ""} onChange={(event) => setValues((old) => ({ ...old, [field.key]: event.target.value }))} className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Choose…</option>{field.options?.map((option) => <option key={option} value={option}>{option}</option>)}</select> : field.type === "boolean" ? <select id={`admin-${field.key}`} value={values[field.key] ?? "false"} onChange={(event) => setValues((old) => ({ ...old, [field.key]: event.target.value }))} className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="true">Yes</option><option value="false">No</option></select> : <Input id={`admin-${field.key}`} required={field.required} type={field.type === "number" ? "number" : field.type === "date" ? "date" : field.type === "datetime-local" ? "datetime-local" : "text"} step={field.type === "number" ? "any" : undefined} value={values[field.key] ?? ""} onChange={(event) => setValues((old) => ({ ...old, [field.key]: event.target.value }))} />}
        </div>)}
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</Button><Button type="button" variant="outline" disabled={busy} onClick={cancelEdit}>Cancel</Button></div>
      </form>}
    </Container>
  </>;
}
