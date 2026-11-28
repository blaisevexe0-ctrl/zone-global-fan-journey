/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Search, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { errMsg, uploadImage } from "@/lib/db";
import { deleteRow, insertRow, listRows, logActivity, updateRow, useAdminRows, type OrderSpec, type Row } from "@/lib/admin";
import { fromLocalInput, toLocalInput } from "@/lib/format";
import { CountryPicker, TimezoneInput } from "@/components/site/country-picker";

/* ---------------------------------- chrome --------------------------------- */

export function AdminPage({
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  eyebrow?: string | undefined;
  title: string;
  description?: string | undefined;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">{eyebrow}</p>}
          <h1 className="mt-1 truncate font-display text-2xl font-bold uppercase tracking-tight sm:text-3xl">{title}</h1>
          {description && <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

export function Panel({ title, description, actions, children, className }: { title?: string | undefined; description?: string | undefined; actions?: ReactNode; children: ReactNode; className?: string | undefined }) {
  return (
    <section className={cn("rounded-xl border border-border bg-card/70", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            {title && <h2 className="truncate text-sm font-semibold uppercase tracking-wider">{title}</h2>}
            {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function StatCard({ label, value, hint, icon, tone = "default" }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode; tone?: "default" | "success" | "warning" | "danger" }) {
  return (
    <div className="rounded-xl border border-border bg-card/70 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
        {icon && (
          <span
            className={cn(
              "grid h-8 w-8 shrink-0 place-items-center rounded-lg border",
              tone === "success" && "border-success/40 bg-success/10 text-success",
              tone === "warning" && "border-warning/40 bg-warning/10 text-warning",
              tone === "danger" && "border-destructive/40 bg-destructive/10 text-destructive",
              tone === "default" && "border-border bg-secondary text-muted-foreground",
            )}
          >
            {icon}
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

const POSITIVE = /^(approved|published|paid|successful|success|delivered|confirmed|active|open|completed|general sale open|presale open|live|shipped)$/i;
const NEGATIVE = /^(rejected|failed|failed to deliver|cancelled|canceled|unpublished|sold out|closed|refunded|expired|suspended)$/i;

export function toneFor(status?: string | null): "success" | "warning" | "danger" | "neutral" {
  const value = (status ?? "").trim();
  if (POSITIVE.test(value)) return "success";
  if (NEGATIVE.test(value)) return "danger";
  if (!value) return "neutral";
  return "warning";
}

export function Pill({ children, tone }: { children: ReactNode; tone?: "success" | "warning" | "danger" | "neutral" }) {
  const resolved = tone ?? toneFor(typeof children === "string" ? children : "");
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider",
        resolved === "success" && "border-success/40 bg-success/10 text-success",
        resolved === "warning" && "border-warning/40 bg-warning/10 text-warning",
        resolved === "danger" && "border-destructive/40 bg-destructive/10 text-destructive",
        resolved === "neutral" && "border-border bg-secondary text-secondary-foreground",
      )}
    >
      {children || "—"}
    </span>
  );
}

export function Notice({ title, children, tone = "warning" }: { title: string; children?: ReactNode; tone?: "warning" | "danger" | "info" }) {
  return (
    <div
      className={cn(
        "rounded-lg border p-3 text-sm",
        tone === "warning" && "border-warning/40 bg-warning/10 text-warning",
        tone === "danger" && "border-destructive/40 bg-destructive/10 text-destructive",
        tone === "info" && "border-border bg-secondary/60 text-muted-foreground",
      )}
    >
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-1 text-xs leading-relaxed opacity-90">{children}</div>}
    </div>
  );
}

/* ---------------------------------- inputs --------------------------------- */

const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/30 disabled:opacity-60";

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputClass, props.className)} />;
}

export function Select({ value, onChange, options, placeholder }: { value: string; onChange: (value: string) => void; options: string[] | { value: string; label: string }[]; placeholder?: string | undefined }) {
  const list = options.map((option) => (typeof option === "string" ? { value: option, label: option } : option));
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass}>
      {placeholder && <option value="">{placeholder}</option>}
      {list.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  size = "md",
  busy,
  disabled,
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "ghost" | "outline" | "danger";
  size?: "sm" | "md";
  busy?: boolean;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || busy}
      title={title}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-60",
        size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-4 py-2 text-sm",
        variant === "primary" && "bg-primary text-primary-foreground hover:bg-primary/90",
        variant === "outline" && "border border-border bg-transparent text-foreground hover:bg-secondary",
        variant === "ghost" && "text-muted-foreground hover:bg-secondary hover:text-foreground",
        variant === "danger" && "border border-destructive/50 bg-destructive/10 text-destructive hover:bg-destructive/20",
      )}
    >
      {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function Modal({ open, title, description, onClose, children }: { open: boolean; title: string; description?: string | undefined; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 py-10 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-xl border border-border bg-card shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider">{title}</h3>
            {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

/* ----------------------------------- form ---------------------------------- */

export type FieldType = "text" | "textarea" | "number" | "date" | "datetime" | "select" | "toggle" | "checkbox" | "image" | "tags" | "lines" | "email" | "country" | "timezone";

export interface FieldSpec {
  key: string;
  label: string;
  type?: FieldType;
  options?: string[];
  required?: boolean;
  hint?: string;
  placeholder?: string;
  step?: string;
  full?: boolean;
}

function initialValue(field: FieldSpec, initial: Row): any {
  const raw = initial[field.key];
  switch (field.type) {
    case "toggle":
    case "checkbox":
      return Boolean(raw);
    case "tags":
      return Array.isArray(raw) ? raw.join(", ") : raw ?? "";
    case "lines":
      return Array.isArray(raw) ? raw.join("\n") : raw ?? "";
    case "datetime":
      return toLocalInput(typeof raw === "string" ? raw : null);
    case "date":
      return typeof raw === "string" ? raw.slice(0, 10) : "";
    default:
      return raw == null ? "" : String(raw);
  }
}

function serialize(fields: FieldSpec[], values: Row): Row {
  const out: Row = {};
  for (const field of fields) {
    const value = values[field.key];
    switch (field.type) {
      case "number":
        out[field.key] = value === "" || value == null ? null : Number(value);
        break;
      case "toggle":
      case "checkbox":
        out[field.key] = Boolean(value);
        break;
      case "tags":
        out[field.key] = String(value ?? "").split(",").map((item) => item.trim()).filter(Boolean);
        break;
      case "lines":
        out[field.key] = String(value ?? "").split("\n").map((item) => item.trim()).filter(Boolean);
        break;
      case "datetime":
        out[field.key] = value ? fromLocalInput(String(value)) : null;
        break;
      case "date":
        out[field.key] = value ? String(value) : null;
        break;
      default:
        out[field.key] = typeof value === "string" && value.trim() === "" ? null : value;
    }
  }
  return out;
}

function ImageField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value)}
          placeholder="https://… or upload a file"
          className={inputClass}
        />
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-secondary">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          Upload
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setBusy(true);
              try {
                onChange(await uploadImage(file));
                toast.success("Image uploaded");
              } catch (error) {
                toast.error(errMsg(error));
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
      </div>
      {value && <img src={value} alt="Preview" className="h-24 w-24 rounded-lg border border-border object-cover" />}
    </div>
  );
}

export function RecordForm({
  fields,
  initial,
  submitLabel = "Save",
  onSubmit,
  onCancel,
}: {
  fields: FieldSpec[];
  initial?: Row | undefined;
  submitLabel?: string;
  onSubmit: (values: Row) => Promise<void>;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<Row>(() => {
    const seed: Row = {};
    for (const field of fields) seed[field.key] = initialValue(field, initial ?? {});
    return seed;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set(key: string, value: unknown) {
    setValues((prev: Row) => ({ ...prev, [key]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const missing = fields.filter((field) => field.required && (values[field.key] === "" || values[field.key] == null));
    if (missing.length) {
      setError(`Please complete: ${missing.map((field) => field.label).join(", ")}`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit(serialize(fields, values));
    } catch (submitError) {
      setError(errMsg(submitError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.key} className={cn("space-y-1.5", (field.full || field.type === "textarea" || field.type === "image" || field.type === "lines") && "sm:col-span-2")}>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {field.label}
              {field.required && <span className="text-destructive"> *</span>}
            </label>
            {field.type === "textarea" && (
              <textarea rows={4} value={values[field.key]} onChange={(event) => set(field.key, event.target.value)} placeholder={field.placeholder} className={inputClass} />
            )}
            {field.type === "lines" && (
              <textarea rows={5} value={values[field.key]} onChange={(event) => set(field.key, event.target.value)} placeholder={field.placeholder ?? "One item per line"} className={inputClass} />
            )}
            {field.type === "select" && <Select value={values[field.key]} onChange={(value) => set(field.key, value)} options={field.options ?? []} placeholder={field.placeholder} />}
            {(field.type === "toggle" || field.type === "checkbox") && (
              <button
                type="button"
                onClick={() => set(field.key, !values[field.key])}
                className={cn(
                  "flex h-9 w-16 items-center rounded-full border px-1 transition",
                  values[field.key] ? "border-success/50 bg-success/20" : "border-border bg-secondary",
                )}
                aria-pressed={Boolean(values[field.key])}
              >
                <span className={cn("h-7 w-7 rounded-full bg-foreground transition", values[field.key] ? "translate-x-7" : "translate-x-0")} />
              </button>
            )}
            {field.type === "image" && <ImageField value={values[field.key]} onChange={(url) => set(field.key, url)} />}
            {field.type === "country" && (
              <CountryPicker
                value={values[field.key]}
                onChange={(value, picked) => {
                  set(field.key, value);
                  // Keep a companion continent/region field in sync when the form has one.
                  if (picked && fields.some((candidate) => candidate.key === "region")) set("region", picked.continent);
                }}
              />
            )}
            {field.type === "timezone" && <TimezoneInput value={values[field.key]} onChange={(value) => set(field.key, value)} />}
            {!["textarea", "lines", "select", "toggle", "checkbox", "image", "country", "timezone"].includes(field.type ?? "text") && (
              <TextInput
                type={field.type === "number" ? "number" : field.type === "date" ? "date" : field.type === "datetime" ? "datetime-local" : field.type === "email" ? "email" : "text"}
                step={field.step}
                value={values[field.key]}
                onChange={(event) => set(field.key, event.target.value)}
                placeholder={field.placeholder}
              />
            )}
            {field.hint && <p className="text-[11px] text-muted-foreground">{field.hint}</p>}
          </div>
        ))}
      </div>
      {error && <Notice title="Could not save" tone="danger">{error}</Notice>}
      <div className="flex justify-end gap-2 border-t border-border pt-3">
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy}>{submitLabel}</Button>
      </div>
    </form>
  );
}

/* --------------------------------- CRUD panel ------------------------------- */

export interface ColumnSpec {
  key: string;
  label: string;
  render?: (row: Row) => ReactNode;
  className?: string;
}

export interface CrudPanelProps {
  table: string;
  title?: string | undefined;
  description?: string | undefined;
  order?: OrderSpec | undefined;
  columns: ColumnSpec[];
  fields: FieldSpec[];
  searchKeys: string[];
  filters?: { key: string; label: string; options: string[] }[] | undefined;
  defaults?: Row | undefined;
  toForm?: ((row: Row) => Row) | undefined;
  toPayload?: ((values: Row, row: Row | null) => Row) | undefined;
  createLabel?: string | undefined;
  canCreate?: boolean | undefined;
  canDelete?: boolean | undefined;
  emptyLabel?: string | undefined;
  rowActions?: ((row: Row, helpers: { refresh: () => Promise<void> }) => ReactNode) | undefined;
  onChanged?: (() => void) | undefined;
  /** Runs after a successful create/update with the saved row (for example to publish to the feed). */
  onSaved?: ((row: Row, mode: "create" | "update") => void | Promise<void>) | undefined;
  headerActions?: ReactNode;
  /** Extra react-query keys (for example public catalogue caches) to refresh after a change. */
  invalidateKeys?: string[] | undefined;
}

export function CrudPanel({
  table,
  title,
  description,
  order,
  columns,
  fields,
  searchKeys,
  filters,
  defaults,
  toForm,
  toPayload,
  createLabel = "Add record",
  canCreate = true,
  canDelete = true,
  emptyLabel = "No records yet",
  rowActions,
  onChanged,
  onSaved,
  headerActions,
  invalidateKeys,
}: CrudPanelProps) {
  const queryClient = useQueryClient();
  const query = useAdminRows(table, order);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<Row | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirming, setConfirming] = useState<Row | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const rows = query.data ?? [];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      for (const [key, value] of Object.entries(active)) {
        if (!value) continue;
        if (String(row[key] ?? "") !== value) return false;
      }
      if (!term) return true;
      return searchKeys.some((key) => String(row[key] ?? "").toLowerCase().includes(term));
    });
  }, [rows, search, active, searchKeys]);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["admin", table] });
    await queryClient.invalidateQueries({ queryKey: ["admin-summary"] });
    for (const key of invalidateKeys ?? []) await queryClient.invalidateQueries({ queryKey: [key] });
    onChanged?.();
  }

  async function notifySaved(row: Row, mode: "create" | "update") {
    if (!onSaved) return;
    try {
      await onSaved(row, mode);
    } catch (error) {
      toast.error(`Saved, but the community feed update failed: ${errMsg(error)}`);
    }
  }

  async function create(values: Row) {
    const payload = toPayload ? toPayload(values, null) : values;
    const created = await insertRow(table, payload);
    await logActivity(`${table}.create`, { id: created?.id ?? null, ...values });
    setCreating(false);
    await refresh();
    toast.success("Record created");
    await notifySaved({ ...payload, ...(created ?? {}) }, "create");
  }

  async function save(values: Row) {
    if (!editing) return;
    const payload = toPayload ? toPayload(values, editing) : values;
    await updateRow(table, editing.id, payload);
    await logActivity(`${table}.update`, { id: editing.id, ...values });
    setEditing(null);
    await refresh();
    toast.success("Changes saved");
    await notifySaved({ ...editing, ...payload }, "update");
  }

  async function remove(row: Row) {
    setBusyId(String(row.id));
    try {
      await deleteRow(table, row.id);
      await logActivity(`${table}.delete`, { id: row.id });
      setConfirming(null);
      await refresh();
      toast.success("Record deleted");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusyId(null);
    }
  }

  const filterList = filters ?? [];

  return (
    <Panel
      title={title}
      description={description}
      actions={
        <>
          {headerActions}
          {canCreate && (
            <Button onClick={() => setCreating(true)} size="sm">
              <Plus className="h-3.5 w-3.5" /> {createLabel}
            </Button>
          )}
        </>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <TextInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search…" className="pl-8" />
        </div>
        {filterList.map((filter) => (
          <div key={filter.key} className="min-w-[150px]">
            <Select
              value={active[filter.key] ?? ""}
              onChange={(value) => setActive((prev) => ({ ...prev, [filter.key]: value }))}
              options={filter.options}
              placeholder={`All ${filter.label.toLowerCase()}`}
            />
          </div>
        ))}
        <p className="ml-auto text-xs text-muted-foreground">
          {filtered.length} of {rows.length}
        </p>
      </div>

      {query.isLoading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Loading…</p>
      ) : query.error ? (
        <Notice title="This table could not be loaded" tone="danger">{errMsg(query.error)}</Notice>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">{rows.length === 0 ? emptyLabel : "No records match your filters"}</p>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                {columns.map((column) => (
                  <th key={column.key} className={cn("whitespace-nowrap px-2 py-2 font-semibold", column.className)}>{column.label}</th>
                ))}
                <th className="px-2 py-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={String(row.id)} className="border-b border-border/60 align-middle last:border-0">
                  {columns.map((column) => (
                    <td key={column.key} className={cn("px-2 py-2.5", column.className)}>
                      {column.render ? column.render(row) : (row[column.key] == null || row[column.key] === "" ? "—" : String(row[column.key]))}
                    </td>
                  ))}
                  <td className="px-2 py-2.5">
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {rowActions?.(row, { refresh })}
                      <Button size="sm" variant="ghost" onClick={() => setEditing(toForm ? toForm(row) : row)} title="Edit">
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </Button>
                      {canDelete && (
                        <Button size="sm" variant="ghost" onClick={() => setConfirming(row)} title="Delete">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={creating} title={createLabel} onClose={() => setCreating(false)}>
        <RecordForm
          fields={fields}
          initial={defaults}
          submitLabel="Create"
          onSubmit={async (values) => {
            try {
              await create(values);
            } catch (error) {
              throw error;
            }
          }}
          onCancel={() => setCreating(false)}
        />
      </Modal>

      <Modal open={!!editing} title="Edit record" onClose={() => setEditing(null)}>
        {editing && <RecordForm fields={fields} initial={editing} onSubmit={save} onCancel={() => setEditing(null)} />}
      </Modal>

      <Modal open={!!confirming} title="Delete record" description="This permanently removes the record from Supabase." onClose={() => setConfirming(null)}>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Delete <span className="font-semibold text-foreground">{String(confirming?.[columns[0]?.key ?? "id"] ?? confirming?.id ?? "this record")}</span>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirming(null)}>Cancel</Button>
            <Button variant="danger" busy={busyId === String(confirming?.id)} onClick={() => confirming && remove(confirming)}>Delete</Button>
          </div>
        </div>
      </Modal>
    </Panel>
  );
}

/* -------------------------------- list editor ------------------------------- */

/** Edits an array of records stored inside a site_settings payload (countries, cities, venues, payment methods). */
export function ListEditor({
  title,
  description,
  items,
  onChange,
  fields,
  columns,
  defaults,
  searchKeys,
  addLabel = "Add entry",
  idKey = "id",
  emptyLabel = "No entries yet",
  note,
}: {
  title: string;
  description?: string | undefined;
  items: Row[];
  onChange: (items: Row[]) => Promise<void>;
  fields: FieldSpec[];
  columns: ColumnSpec[];
  defaults?: Row | undefined;
  searchKeys: string[];
  addLabel?: string | undefined;
  idKey?: string | undefined;
  emptyLabel?: string | undefined;
  note?: ReactNode;
}) {
  const rows = items ?? [];
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirming, setConfirming] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) => searchKeys.some((key) => String(row[key] ?? "").toLowerCase().includes(term)));
  }, [rows, search, searchKeys]);

  async function persist(next: Row[]) {
    setBusy(true);
    try {
      await onChange(next);
      setEditing(null);
      setCreating(false);
      setConfirming(null);
      toast.success("Saved");
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  }

  function create(values: Row) {
    const id = String(defaults?.[idKey] ?? "") || `row-${Date.now().toString(36)}`;
    return persist([...rows, { [idKey]: id, ...(defaults ?? {}), ...values }]);
  }

  function save(values: Row) {
    if (!editing) return Promise.resolve();
    return persist(rows.map((row) => (row[idKey] === editing[idKey] ? { ...row, ...values } : row)));
  }

  return (
    <Panel
      title={title}
      description={description}
      actions={
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="h-3.5 w-3.5" /> {addLabel}
        </Button>
      }
    >
      {note && <div className="mb-3">{note}</div>}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <TextInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search…" className="pl-8" />
        </div>
        <p className="ml-auto text-xs text-muted-foreground">{filtered.length} of {rows.length}</p>
      </div>

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{rows.length === 0 ? emptyLabel : "No entries match your search"}</p>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                {columns.map((column) => (
                  <th key={column.key} className={cn("whitespace-nowrap px-2 py-2 font-semibold", column.className)}>{column.label}</th>
                ))}
                <th className="px-2 py-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={String(row[idKey])} className="border-b border-border/60 last:border-0">
                  {columns.map((column) => (
                    <td key={column.key} className={cn("px-2 py-2.5", column.className)}>
                      {column.render ? column.render(row) : (row[column.key] == null || row[column.key] === "" ? "—" : String(row[column.key]))}
                    </td>
                  ))}
                  <td className="px-2 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setEditing(row)}>
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setConfirming(row)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={creating} title={addLabel} onClose={() => setCreating(false)}>
        <RecordForm fields={fields} initial={defaults} submitLabel="Add" onSubmit={create} onCancel={() => setCreating(false)} />
      </Modal>
      <Modal open={!!editing} title="Edit entry" onClose={() => setEditing(null)}>
        {editing && <RecordForm fields={fields} initial={editing} onSubmit={save} onCancel={() => setEditing(null)} />}
      </Modal>
      <Modal open={!!confirming} title="Remove entry" onClose={() => setConfirming(null)}>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Remove <span className="font-semibold text-foreground">{String(confirming?.[columns[0]?.key ?? idKey] ?? "")}</span> from this list? Existing events keep their own country and city values.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirming(null)}>Cancel</Button>
            <Button variant="danger" busy={busy} onClick={() => confirming && persist(rows.filter((row) => row[idKey] !== confirming[idKey]))}>Remove</Button>
          </div>
        </div>
      </Modal>
    </Panel>
  );
}

export { listRows };
