import { ShoppingBag } from "lucide-react";
import type { Row } from "@/lib/admin";
import { dateTime, money } from "@/lib/format";
import { AdminPage, CrudPanel, Notice, Panel, Pill, StatCard, type ColumnSpec, type FieldSpec } from "../ui";
import { QuickStatus, useRows } from "./common";

export const ORDER_STATUS = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled", "Refunded"];
export const PRODUCT_CATEGORIES = ["Apparel", "Music", "Accessories", "Collectibles", "Digital", "Member Exclusive"];

export const PRODUCT_FIELDS: FieldSpec[] = [
  { key: "name", label: "Product name", required: true },
  { key: "category", label: "Category", type: "select", options: PRODUCT_CATEGORIES },
  { key: "price", label: "Price", type: "number", step: "0.01", required: true },
  { key: "currency", label: "Currency", type: "select", options: ["PHP", "USD"] },
  { key: "stock", label: "Stock on hand", type: "number", step: "1" },
  { key: "image", label: "Main image", type: "image" },
  { key: "extraImages", label: "Gallery image URLs", type: "textarea", hint: "One URL per line" },
  { key: "variantsText", label: "Variants", placeholder: "S, M, L / Black, White" },
  { key: "published", label: "Published in the shop", type: "toggle" },
  { key: "description", label: "Description", type: "textarea", full: true },
];

export function productToForm(row: Row): Row {
  return {
    ...row,
    image: row.image_url ?? "",
    extraImages: Array.isArray(row.gallery) ? row.gallery.join("\n") : "",
    variantsText: Array.isArray(row.variants) ? row.variants.join(", ") : "",
    published: Boolean(row.published),
  };
}

export function productToPayload(values: Row, row: Row | null): Row {
  const { image, extraImages, variantsText, ...rest } = values;
  return {
    ...rest,
    price: Number(values.price ?? 0),
    stock: values.stock === "" || values.stock == null ? null : Number(values.stock),
    published: Boolean(values.published),
    image_url: image || row?.image_url || null,
    gallery: String(extraImages ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    variants: String(variantsText ?? "")
      .split(",")
      .map((line) => line.trim())
      .filter(Boolean),
  };
}

const PRODUCT_COLUMNS: ColumnSpec[] = [
  {
    key: "name",
    label: "Product",
    render: (row) => (
      <div className="flex items-center gap-2">
        {row.image_url ? <img src={String(row.image_url)} alt="" className="h-8 w-8 rounded object-cover" /> : <span className="grid h-8 w-8 place-items-center rounded bg-secondary"><ShoppingBag className="h-3.5 w-3.5" /></span>}
        <span className="font-medium">{String(row.name ?? "—")}</span>
      </div>
    ),
  },
  { key: "category", label: "Category", render: (row) => <Pill>{String(row.category ?? "Merch")}</Pill> },
  { key: "price", label: "Price", render: (row) => money(Number(row.price ?? 0), String(row.currency ?? "PHP")) },
  { key: "stock", label: "Stock", render: (row) => (row.stock == null ? "—" : Number(row.stock).toLocaleString()) },
  { key: "published", label: "Shop", render: (row) => <Pill tone={row.published ? "success" : "neutral"}>{row.published ? "Published" : "Draft"}</Pill> },
];

const ORDER_COLUMNS: ColumnSpec[] = [
  { key: "order_ref", label: "Order", render: (row) => <span className="font-mono text-xs font-semibold">{String(row.order_ref ?? "—")}</span> },
  { key: "quantity", label: "Qty", render: (row) => String(row.quantity ?? 1) },
  { key: "total_amount", label: "Total", render: (row) => money(Number(row.total_amount ?? 0)) },
  { key: "payment_status", label: "Payment", render: (row) => <QuickStatus table="product_orders" row={row} field="payment_status" options={["Pending", "Processing", "Awaiting Confirmation", "Paid", "Failed", "Cancelled", "Refunded"]} label="Payment status" /> },
  { key: "status", label: "Fulfilment", render: (row) => <QuickStatus table="product_orders" row={row} field="status" options={ORDER_STATUS} label="Order status" /> },
  { key: "tracking_number", label: "Tracking", render: (row) => <span className="font-mono text-xs">{String(row.tracking_number ?? "—")}</span> },
  { key: "created_at", label: "Ordered", render: (row) => <span className="text-xs text-muted-foreground">{dateTime(row.created_at)}</span> },
];

export function MerchSection() {
  const orders = useRows("product_orders", { column: "created_at", ascending: false });
  const orderRows = orders.data ?? [];
  const paid = orderRows.filter((row) => String(row.payment_status ?? "").toLowerCase() === "paid");

  return (
    <AdminPage
      eyebrow="Commerce"
      title="Merchandise Shop"
      description="Catalogue, stock, images and order fulfilment. Products publish to the public shop immediately when marked published."
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Orders" value={orderRows.length} icon={<ShoppingBag className="h-4 w-4" />} />
        <StatCard label="Paid revenue" value={money(paid.reduce((total, row) => total + Number(row.total_amount ?? 0), 0))} tone="success" icon={<ShoppingBag className="h-4 w-4" />} />
        <StatCard label="Awaiting fulfilment" value={orderRows.filter((row) => /pending|confirmed|processing/i.test(String(row.status ?? ""))).length} tone="warning" icon={<ShoppingBag className="h-4 w-4" />} />
        <StatCard label="Shipped" value={orderRows.filter((row) => /shipped|delivered/i.test(String(row.status ?? ""))).length} icon={<ShoppingBag className="h-4 w-4" />} />
      </div>

      <CrudPanel
        table="products"
        title="Product catalogue"
        description="Stock counts are informational here; orders decrement stock through the checkout function."
        order={{ column: "name", ascending: true }}
        fields={PRODUCT_FIELDS}
        columns={PRODUCT_COLUMNS}
        searchKeys={["name", "category"]}
        filters={[{ key: "category", label: "Category", options: PRODUCT_CATEGORIES }]}
        defaults={{ category: "Apparel", currency: "PHP", published: false, price: 0 }}
        toForm={productToForm}
        toPayload={productToPayload}
        createLabel="Add product"
        emptyLabel="No products yet."
        invalidateKeys={["products"]}
      />

      <CrudPanel
        table="product_orders"
        title="Orders"
        description="Update fulfilment, tracking and payment verification. Customers see these statuses in their order history."
        order={{ column: "created_at", ascending: false }}
        fields={[
          { key: "status", label: "Fulfilment status", type: "select", options: ORDER_STATUS },
          { key: "payment_status", label: "Payment status", type: "select", options: ["Pending", "Processing", "Awaiting Confirmation", "Paid", "Failed", "Cancelled", "Refunded"] },
          { key: "tracking_number", label: "Tracking number" },
          { key: "payment_method", label: "Payment method" },
          { key: "payment_reference", label: "Payment reference" },
          { key: "adminNote", label: "Internal note", type: "textarea", full: true },
        ]}
        columns={ORDER_COLUMNS}
        searchKeys={["order_ref", "tracking_number", "payment_reference", "status", "payment_status"]}
        filters={[
          { key: "status", label: "Fulfilment", options: ORDER_STATUS },
          { key: "payment_status", label: "Payment", options: ["Pending", "Processing", "Awaiting Confirmation", "Paid", "Failed", "Cancelled", "Refunded"] },
        ]}
        canCreate={false}
        toForm={(row) => ({ ...row, adminNote: row.shipping?.adminNote ?? "" })}
        toPayload={(values, row) => {
          const { adminNote, ...rest } = values;
          return { ...rest, shipping: { ...(row?.shipping ?? {}), adminNote } };
        }}
        emptyLabel="No orders yet."
      />

      <Panel title="Shipping details" description="Delivery address captured at checkout for each order.">
        {orderRows.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">No shipping details yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {orderRows.slice(0, 8).map((row) => (
              <li key={String(row.id)} className="rounded-lg border border-border px-3 py-2">
                <p className="font-mono text-xs font-semibold">{String(row.order_ref ?? "—")}</p>
                <p className="text-muted-foreground">
                  {[row.shipping?.name, row.shipping?.phone, row.shipping?.address, row.shipping?.city, row.shipping?.country].filter(Boolean).join(" · ") || "No address on file"}
                </p>
              </li>
            ))}
          </ul>
        )}
        <Notice title="Digital products" tone="info">
          Digital items are managed in Digital Merchandise; they do not need shipping or tracking.
        </Notice>
      </Panel>
    </AdminPage>
  );
}
