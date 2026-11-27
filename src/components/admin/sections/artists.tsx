import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ArchiveRestore, ExternalLink, Mic2, Pencil, Plus, Search, Trash2, UserRoundPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { deleteRow, insertRow, logActivity, updateRow, useAdminRows, type Row } from "@/lib/admin";
import { errMsg } from "@/lib/db";
import { dateOnly } from "@/lib/format";
import {
  ARTIST_TYPES,
  loadArtistDirectory,
  makeMemberId,
  nextSortOrder,
  parseSocials,
  profileOf,
  removeArtistProfile,
  saveArtistProfile,
  slugify,
  socialsToLines,
  type ArtistDirectory,
  type ArtistMember,
} from "@/lib/artist-profile";
import { AdminPage, Button, Modal, Notice, Panel, Pill, RecordForm, Select, StatCard, TextInput, type FieldSpec } from "../ui";

const PUBLICATION_STATUSES = ["Draft", "Published", "Unpublished", "Archived"];

const ARTIST_FIELDS: FieldSpec[] = [
  { key: "stage_name", label: "Artist name", required: true, hint: "Public display name on the website" },
  { key: "name", label: "Full / legal name" },
  { key: "artist_type", label: "Artist type", type: "select", options: ARTIST_TYPES },
  { key: "agency", label: "Agency" },
  { key: "debut_date", label: "Debut date", type: "date" },
  { key: "nationality", label: "Nationality" },
  { key: "position", label: "Position / role", hint: "Optional, for example Leader or Main Vocalist" },
  { key: "Status", label: "Publication status", type: "select", options: PUBLICATION_STATUSES, hint: "Only Published artists appear on the public website" },
  { key: "active", label: "Active artist", type: "toggle", hint: "Switch off to flag the artist as inactive" },
  { key: "sort_order", label: "Display order", type: "number" },
  { key: "birthday", label: "Birthday" },
  { key: "profile_image", label: "Artist profile picture", type: "image" },
  { key: "socialText", label: "Social media links", type: "textarea", hint: "One per line: Instagram | https://instagram.com/zone" },
  { key: "description", label: "Biography", type: "textarea", full: true },
];

const MEMBER_FIELDS: FieldSpec[] = [
  { key: "name", label: "Member name", required: true },
  { key: "position", label: "Position" },
  { key: "profile_image", label: "Member profile picture", type: "image" },
  { key: "bio", label: "Short biography", type: "textarea", full: true },
];

export function ArtistsSection() {
  const queryClient = useQueryClient();
  const artists = useAdminRows("artists", { column: "sort_order", ascending: true });
  const directory = useQuery({ queryKey: ["admin", "artist-directory"], queryFn: loadArtistDirectory });

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [sort, setSort] = useState("order");

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [membersFor, setMembersFor] = useState<Row | null>(null);
  const [confirming, setConfirming] = useState<Row | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const rows: Row[] = artists.data ?? [];
  const dir: ArtistDirectory = directory.data ?? {};

  /** Keeps the admin list, the directory document and the public pages in sync. */
  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "artists"] }),
      queryClient.invalidateQueries({ queryKey: ["admin", "artist-directory"] }),
      queryClient.invalidateQueries({ queryKey: ["artist-directory"] }),
      queryClient.invalidateQueries({ queryKey: ["artists"] }),
      queryClient.invalidateQueries({ queryKey: ["artist"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-summary"] }),
    ]);
  }

  const stats = useMemo(() => {
    const published = rows.filter((row) => String(row.Status ?? "") === "Published").length;
    const active = rows.filter((row) => profileOf(dir, row.id).active).length;
    const groups = rows.filter((row) => profileOf(dir, row.id).artist_type === "Group").length;
    const archived = rows.filter((row) => profileOf(dir, row.id).archived).length;
    return { total: rows.length, published, active, groups, archived };
  }, [rows, dir]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = rows.filter((row) => {
      const prof = profileOf(dir, row.id);
      if (typeFilter && prof.artist_type !== typeFilter) return false;
      if (activeFilter && String(prof.active) !== activeFilter) return false;
      if (statusFilter && String(row.Status ?? "") !== statusFilter) return false;
      if (!term) return true;
      return [row.stage_name, row.name, row.position, prof.agency, prof.nationality]
        .some((value) => String(value ?? "").toLowerCase().includes(term));
    });
    const sorted = [...list];
    sorted.sort((a, b) => {
      const left = String(a.stage_name || a.name || "");
      const right = String(b.stage_name || b.name || "");
      if (sort === "name") return left.localeCompare(right);
      if (sort === "nameDesc") return right.localeCompare(left);
      if (sort === "newest") return Number(b.id) - Number(a.id);
      return Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0);
    });
    return sorted;
  }, [rows, dir, search, typeFilter, statusFilter, activeFilter, sort]);

  const defaults: Row = {
    artist_type: "Solo",
    agency: "CM Entertainment",
    nationality: "",
    active: true,
    Status: "Draft",
    sort_order: nextSortOrder(rows),
    socialText: "",
  };

  function toForm(row: Row): Row {
    const prof = profileOf(dir, row.id);
    return {
      ...row,
      artist_type: prof.artist_type,
      agency: prof.agency,
      nationality: prof.nationality,
      active: prof.active,
      socialText: socialsToLines(row.socials),
      sort_order: row.sort_order ?? 0,
    };
  }

  async function createArtist(values: Row) {
    const displayName = String(values.stage_name || values.name || "").trim();
    if (!displayName) throw new Error("Artist name is required.");
    const created = await insertRow("artists", {
      name: String(values.name || displayName).trim(),
      stage_name: displayName,
      slug: slugify(displayName),
      position: values.position ?? null,
      birthday: values.birthday ?? null,
      debut_date: values.debut_date ?? null,
      description: values.description ?? null,
      profile_image: values.profile_image ?? null,
      socials: parseSocials(values.socialText),
      Status: values.Status || "Draft",
      sort_order: values.sort_order === "" || values.sort_order == null ? nextSortOrder(rows) : Number(values.sort_order),
    });
    await saveArtistProfile(created.id, {
      artist_type: String(values.artist_type || "Solo"),
      agency: String(values.agency ?? ""),
      nationality: String(values.nationality ?? ""),
      active: Boolean(values.active),
      archived: false,
      members: [],
    });
    await logActivity("artists.create", { id: created.id, name: displayName });
    setCreating(false);
    await refresh();
    toast.success(`${displayName} created`);
  }

  async function saveArtist(values: Row) {
    if (!editing) return;
    const id = editing.id;
    const displayName = String(values.stage_name || values.name || "").trim();
    if (!displayName) throw new Error("Artist name is required.");
    await updateRow("artists", id, {
      name: String(values.name || displayName).trim(),
      stage_name: displayName,
      position: values.position ?? null,
      birthday: values.birthday ?? null,
      debut_date: values.debut_date ?? null,
      description: values.description ?? null,
      profile_image: values.profile_image ?? null,
      socials: parseSocials(values.socialText),
      Status: values.Status || editing.Status || "Draft",
      sort_order: Number(values.sort_order ?? editing.sort_order ?? 0),
    });
    const current = profileOf(dir, id);
    await saveArtistProfile(id, {
      ...current,
      artist_type: String(values.artist_type || current.artist_type),
      agency: String(values.agency ?? ""),
      nationality: String(values.nationality ?? ""),
      active: Boolean(values.active),
    });
    await logActivity("artists.update", { id, name: displayName });
    setEditing(null);
    await refresh();
    toast.success("Artist saved");
  }

  async function togglePublish(row: Row) {
    const published = String(row.Status ?? "") === "Published";
    setBusyId(String(row.id));
    try {
      await updateRow("artists", row.id, { Status: published ? "Unpublished" : "Published" });
      await logActivity(published ? "artists.unpublish" : "artists.publish", { id: row.id });
      await refresh();
      toast.success(published ? "Artist unpublished" : "Artist published");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusyId(null);
    }
  }

  async function toggleActive(row: Row) {
    const current = profileOf(dir, row.id);
    setBusyId(String(row.id));
    try {
      await saveArtistProfile(row.id, { ...current, active: !current.active });
      await logActivity("artists.active", { id: row.id, active: !current.active });
      await refresh();
      toast.success(current.active ? "Marked inactive" : "Marked active");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusyId(null);
    }
  }

  async function setArchived(row: Row, archived: boolean) {
    setBusyId(String(row.id));
    try {
      const current = profileOf(dir, row.id);
      if (archived) await updateRow("artists", row.id, { Status: "Unpublished" });
      await saveArtistProfile(row.id, { ...current, archived });
      await logActivity(archived ? "artists.archive" : "artists.restore", { id: row.id });
      await refresh();
      toast.success(archived ? "Artist archived and unpublished" : "Artist restored to the roster");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusyId(null);
    }
  }

  async function removeArtist(row: Row) {
    setBusyId(String(row.id));
    try {
      await deleteRow("artists", row.id);
      await removeArtistProfile(row.id);
      await logActivity("artists.delete", { id: row.id, name: row.stage_name ?? row.name });
      setConfirming(null);
      await refresh();
      toast.success("Artist deleted");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusyId(null);
    }
  }

  async function saveMembers(row: Row, members: ArtistMember[]) {
    const current = profileOf(dir, row.id);
    await saveArtistProfile(row.id, { ...current, members });
    await logActivity("artists.members", { id: row.id, count: members.length });
    await refresh();
  }

  return (
    <AdminPage
      eyebrow="Talent"
      title="Artists Management"
      description="Create and manage every ZONÉ artist, solo or group, and publish profiles to the public website."
      actions={
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" /> Create artist
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total artists" value={stats.total} hint={`${stats.published} published`} icon={<Mic2 className="h-4 w-4" />} />
        <StatCard label="Active" value={stats.active} hint="Available for bookings" tone="success" icon={<Users className="h-4 w-4" />} />
        <StatCard label="Groups" value={stats.groups} hint="With member rosters" icon={<Users className="h-4 w-4" />} />
        <StatCard label="Archived" value={stats.archived} hint="Hidden from the website" tone="warning" icon={<Archive className="h-4 w-4" />} />
      </div>

      <Panel
        title="Roster"
        description="Search, filter and sort the roster. Archived artists stay in the database."
        actions={
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="h-3.5 w-3.5" /> Create artist
          </Button>
        }
      >
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <TextInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search artists, agency, nationality…"
              className="pl-8"
            />
          </div>
          <div className="min-w-[140px]"><Select value={typeFilter} onChange={setTypeFilter} options={ARTIST_TYPES} placeholder="All types" /></div>
          <div className="min-w-[140px]"><Select value={statusFilter} onChange={setStatusFilter} options={PUBLICATION_STATUSES} placeholder="All statuses" /></div>
          <div className="min-w-[150px]">
            <Select
              value={activeFilter}
              onChange={setActiveFilter}
              options={[{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }]}
              placeholder="Active and inactive"
            />
          </div>
          <div className="min-w-[160px]">
            <Select
              value={sort}
              onChange={setSort}
              options={[
                { value: "order", label: "Display order" },
                { value: "name", label: "Name A–Z" },
                { value: "nameDesc", label: "Name Z–A" },
                { value: "newest", label: "Newest first" },
              ]}
            />
          </div>
        </div>

        {artists.isLoading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Loading artists…</p>
        ) : artists.error ? (
          <Notice title="Artists could not be loaded" tone="danger">{errMsg(artists.error)}</Notice>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-muted-foreground">
              {rows.length === 0 ? "No artists yet. Use Create artist to add the first one." : "No artists match your filters."}
            </p>
            {rows.length === 0 && (
              <div className="mt-3 flex justify-center">
                <Button onClick={() => setCreating(true)}>
                  <Plus className="h-4 w-4" /> Create artist
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-2 py-2 font-semibold">Artist</th>
                  <th className="px-2 py-2 font-semibold">Type</th>
                  <th className="px-2 py-2 font-semibold">Agency</th>
                  <th className="px-2 py-2 font-semibold">Debut</th>
                  <th className="px-2 py-2 font-semibold">Members</th>
                  <th className="px-2 py-2 font-semibold">Status</th>
                  <th className="px-2 py-2 font-semibold">Active</th>
                  <th className="px-2 py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const prof = profileOf(dir, row.id);
                  const published = String(row.Status ?? "") === "Published";
                  const busy = busyId === String(row.id);
                  return (
                    <tr key={String(row.id)} className="border-b border-border/60 last:border-0">
                      <td className="px-2 py-2.5">
                        <div className="flex items-center gap-2">
                          {row.profile_image ? (
                            <img src={String(row.profile_image)} alt="" className="h-10 w-10 rounded-lg object-cover" />
                          ) : (
                            <span className="grid h-10 w-10 place-items-center rounded-lg bg-secondary"><Mic2 className="h-4 w-4" /></span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-medium">{String(row.stage_name || row.name || "—")}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {[row.name, prof.nationality].filter(Boolean).join(" · ") || "—"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-2.5">{prof.artist_type}</td>
                      <td className="px-2 py-2.5 text-xs text-muted-foreground">{prof.agency || "—"}</td>
                      <td className="px-2 py-2.5 text-xs">{row.debut_date ? dateOnly(row.debut_date) : "—"}</td>
                      <td className="px-2 py-2.5 text-xs">{prof.members.length ? `${prof.members.length} members` : "—"}</td>
                      <td className="px-2 py-2.5">
                        <div className="flex flex-col items-start gap-1">
                          <Pill>{String(row.Status ?? "Draft")}</Pill>
                          {prof.archived && <Pill tone="warning">Archived</Pill>}
                        </div>
                      </td>
                      <td className="px-2 py-2.5">
                        <button type="button" onClick={() => toggleActive(row)} disabled={busy} title="Toggle active status">
                          <Pill tone={prof.active ? "success" : "neutral"}>{prof.active ? "Active" : "Inactive"}</Pill>
                        </button>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <a
                            href={`/artists/${row.id}`}
                            target="_blank"
                            rel="noreferrer"
                            title="View public profile"
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          <Button size="sm" variant="ghost" busy={busy} onClick={() => togglePublish(row)} title={published ? "Unpublish artist" : "Publish artist"}>
                            {published ? "Unpublish" : "Publish"}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setMembersFor(row)} title="Manage group members">
                            <Users className="h-3.5 w-3.5" /> Members
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditing(toForm(row))} title="Edit artist">
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </Button>
                          <Button size="sm" variant="ghost" busy={busy} onClick={() => setArchived(row, !prof.archived)} title={prof.archived ? "Restore artist" : "Archive artist"}>
                            {prof.archived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setConfirming(row)} title="Delete artist">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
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

      <Modal open={creating} title="Create artist" description="New artists start as drafts until you publish them." onClose={() => setCreating(false)}>
        <RecordForm fields={ARTIST_FIELDS} initial={defaults} submitLabel="Create artist" onSubmit={createArtist} onCancel={() => setCreating(false)} />
      </Modal>

      <Modal open={Boolean(editing)} title="Edit artist" onClose={() => setEditing(null)}>
        {editing && (
          <RecordForm fields={ARTIST_FIELDS} initial={editing} submitLabel="Save changes" onSubmit={saveArtist} onCancel={() => setEditing(null)} />
        )}
      </Modal>

      {membersFor && (
        <MembersModal
          artist={membersFor}
          members={profileOf(dir, membersFor.id).members}
          onSave={(members) => saveMembers(membersFor, members)}
          onClose={() => setMembersFor(null)}
        />
      )}

      <Modal open={Boolean(confirming)} title="Delete artist" description="This permanently removes the artist from Supabase." onClose={() => setConfirming(null)}>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Delete <span className="font-semibold text-foreground">{String(confirming?.stage_name || confirming?.name || "this artist")}</span>? Their
            profile, biography and member roster will be removed. Releases and reservations are not affected.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirming(null)}>Cancel</Button>
            <Button variant="danger" busy={busyId === String(confirming?.id)} onClick={() => confirming && removeArtist(confirming)}>
              Delete artist
            </Button>
          </div>
        </div>
      </Modal>
    </AdminPage>
  );
}

function MembersModal({
  artist,
  members,
  onSave,
  onClose,
}: {
  artist: Row;
  members: ArtistMember[];
  onSave: (members: ArtistMember[]) => Promise<void>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<ArtistMember[]>(members);
  const [selected, setSelected] = useState<ArtistMember | null>(null);
  const [busy, setBusy] = useState(false);

  async function persist(next: ArtistMember[], message: string) {
    setBusy(true);
    try {
      await onSave(next);
      setDraft(next);
      setSelected(null);
      toast.success(message);
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  }

  async function upsert(values: Row) {
    const name = String(values.name ?? "").trim();
    if (!name) return;
    if (selected) {
      const next = draft.map((member) =>
        member.id === selected.id
          ? {
              ...member,
              name,
              position: String(values.position ?? ""),
              profile_image: String(values.profile_image ?? ""),
              bio: String(values.bio ?? ""),
            }
          : member,
      );
      await persist(next, "Member updated");
      return;
    }
    const next: ArtistMember[] = [
      ...draft,
      {
        id: makeMemberId(),
        name,
        position: String(values.position ?? ""),
        profile_image: String(values.profile_image ?? ""),
        bio: String(values.bio ?? ""),
      },
    ];
    await persist(next, "Member added");
  }

  return (
    <Modal
      open
      title={`${String(artist.stage_name || artist.name || "Artist")} — members`}
      description="Group rosters appear on the public artist profile."
      onClose={onClose}
    >
      <div className="space-y-4">
        {draft.length === 0 ? (
          <p className="rounded-lg border border-border bg-secondary/50 p-3 text-sm text-muted-foreground">
            No members yet. Add the first member below.
          </p>
        ) : (
          <ul className="space-y-2">
            {draft.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-2">
                {member.profile_image ? (
                  <img src={member.profile_image} alt="" className="h-10 w-10 rounded object-cover" />
                ) : (
                  <span className="grid h-10 w-10 place-items-center rounded bg-secondary"><UserRoundPlus className="h-4 w-4" /></span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{member.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{member.position || "Member"}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setSelected(member)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  busy={busy}
                  onClick={() => persist(draft.filter((item) => item.id !== member.id), "Member removed")}
                  title="Remove member"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <div className="rounded-lg border border-border p-3">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {selected ? `Editing ${selected.name}` : "Add member"}
          </p>
          <RecordForm
            key={selected?.id ?? "new"}
            fields={MEMBER_FIELDS}
            initial={selected ?? { name: "", position: "", profile_image: "", bio: "" }}
            submitLabel={selected ? "Save member" : "Add member"}
            onSubmit={upsert}
            onCancel={() => setSelected(null)}
          />
        </div>
      </div>
    </Modal>
  );
}
