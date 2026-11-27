import { Download } from "lucide-react";
import { useSiteSetting, type Row } from "@/lib/admin";
import { money } from "@/lib/format";
import { AdminPage, CrudPanel, ListEditor, Notice, Panel, Pill, StatCard, type ColumnSpec, type FieldSpec } from "../ui";
import { PRODUCT_CATEGORIES, productToForm, productToPayload } from "./merch";
import { useRows } from "./common";

const DIGITAL_DEFAULTS = {
  deliveryNote: "Digital items are delivered to your account after payment is verified.",
  licenseTerms: "Personal use only. Redistribution or resale is not permitted.",
  accessDays: "365",
  bundles: [] as Row[],
};

const FIELDS: FieldSpec[] = [
  { key: "name", label: "Digital product name", required: true, placeholder: "Digital Album — Deluxe" },
  { key: "price", label: "Price", type: "number", step: "0.01", required: true },
  { key: "currency", label: "Currency", type: "select", options: ["PHP", "USD"] },
  { key: "stock", label: "Licences available", type: "number", step: "1", hint: "Leave empty for unlimited" },
  { key: "image", label: "Cover image", type: "image" },
  { key: "variantsText", label: "Formats", placeholder: "MP3, WAV, FLAC" },
  { key: "published", label: "Published in the shop", type: "toggle" },
  { key: "description", label: "Description and contents", type: "textarea", full: true },
];

const COLUMNS: ColumnSpec[] = [
  { key: "name", label: "Product", render: (row) => <span className="font-medium">{String(row.name ?? "—")}</span> },
  { key: "price", label: "Price", render: (row) => money(Number(row.price ?? 0), String(row.currency ?? "PHP")) },
  { key: "stock", label: "Licences", render: (row) => (row.stock == null ? "Unlimited" : Number(row.stock).toLocaleString()) },
  { key: "published", label: "Shop", render: (row) => <Pill tone={row.published ? "success" : "neutral"}>{row.published ? "Published" : "Draft"}</Pill> },
];

const BUNDLE_FIELDS: FieldSpec[] = [
  { key: "name", label: "Bundle name", required: true },
  { key: "contents", label: "Included items", type: "textarea" },
  { key: "price", label: "Bundle price", type: "number", step: "0.01" },
  { key: "status", label: "Status", type: "select", options: ["Active", "Inactive"] },
];

const BUNDLE_COLUMNS: ColumnSpec[] = [
  { key: "name", label: "Bundle", render: (row) => <span className="font-medium">{String(row.name ?? "—")}</span> },
  { key: "price", label: "Price", render: (row) => money(Number(row.price ?? 0)) },
  { key: "status", label: "Status", render: (row) => <Pill>{String(row.status ?? "Active")}</Pill> },
];

export function DigitalSection() {
  const settings = useSiteSetting("admin.digital", DIGITAL_DEFAULTS);
  const products = useRows("products");
  const digital = (products.data ?? []).filter((row) => String(row.category ?? "") === "Digital");
  const orders = useRows("product_orders");

  return (
    <AdminPage
      eyebrow="Commerce"
      title="Digital Merchandise"
      description="Downloads, digital albums and member-exclusive bundles. Digital items are delivered without shipping."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Digital products" value={digital.length} icon={<Download className="h-4 w-4" />} />
        <StatCard label="Published" value={digital.filter((row) => row.published).length} tone="success" icon={<Download className="h-4 w-4" />} />
        <StatCard label="Access window" value={`${settings.value.accessDays || "—"} days`} hint="Download link validity" icon={<Download className="h-4 w-4" />} />
      </div>

      <Notice title="Digital delivery needs a file host" tone="info">
        Product records, prices and stock are live in Supabase. Attach the download file or access instructions in the description; delivery emails require a mail provider to be connected.
      </Notice>

      <CrudPanel
        table="products"
        title="Digital products"
        description="Created with the Digital category so they appear in the digital section of the shop."
        fields={FIELDS}
        columns={COLUMNS}
        searchKeys={["name"]}
        filters={[{ key: "category", label: "Category", options: PRODUCT_CATEGORIES }]}
        defaults={{ category: "Digital", currency: "PHP", published: false, price: 0 }}
        toForm={productToForm}
        toPayload={(values, row) => ({ ...productToPayload(values, row), category: "Digital" })}
        createLabel="Add digital product"
        emptyLabel="No digital products yet."
        invalidateKeys={["products"]}
      />

      <ListEditor
        title="Bundles"
        description="Bundled digital offers shown alongside the individual products."
        items={settings.value.bundles}
        onChange={(items) => settings.save({ ...settings.value, bundles: items })}
        fields={BUNDLE_FIELDS}
        columns={BUNDLE_COLUMNS}
        searchKeys={["name", "status"]}
        defaults={{ status: "Active" }}
        addLabel="Add bundle"
        emptyLabel="No bundles yet"
      />

      <Panel title="Delivery terms" description="Shown to customers on digital product pages.">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Delivery note</span>
            <textarea
              defaultValue={settings.value.deliveryNote}
              onBlur={(event) => settings.save({ ...settings.value, deliveryNote: event.target.value }).catch(() => undefined)}
              className="min-h-[80px] w-full rounded-lg border border-border bg-background px-3 py-2"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Licence terms</span>
            <textarea
              defaultValue={settings.value.licenseTerms}
              onBlur={(event) => settings.save({ ...settings.value, licenseTerms: event.target.value }).catch(() => undefined)}
              className="min-h-[80px] w-full rounded-lg border border-border bg-background px-3 py-2"
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Access window (days)</span>
            <input
              type="number"
              defaultValue={settings.value.accessDays}
              onBlur={(event) => settings.save({ ...settings.value, accessDays: event.target.value }).catch(() => undefined)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2"
            />
          </label>
        </div>
      </Panel>

      <Panel title="Recent digital orders" description="Orders that contain digital items are fulfilled without tracking.">
        {(orders.data ?? []).length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <p className="text-sm text-muted-foreground">
            {(orders.data ?? []).length} order(s) recorded. Manage them in Merchandise Shop → Orders.
          </p>
        )}
      </Panel>
    </AdminPage>
  );
}
