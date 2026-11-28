import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, Package, Truck } from "lucide-react";
import { toast } from "sonner";
import { errMsg } from "@/lib/db";
import { logActivity, updateRow, type Row } from "@/lib/admin";
import { dateTime, money } from "@/lib/format";
import { Button, CrudPanel, Modal, Notice, Pill, Select, TextInput, type ColumnSpec } from "../ui";
import { QuickStatus, useRows } from "./common";

/** Fulfilment states used by shop orders (checkout writes "Awaiting Payment" first). */
export const ORDER_STATUS = [
  "Awaiting Payment",
  "Pending",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Refund Requested",
  "Refunded",
];

export const PAYMENT_STATUS = ["Pending", "Processing", "Awaiting Confirmation", "Paid", "Failed", "Cancelled", "Refunded"];

const ADDRESS_FIELDS: [string, string][] = [
  ["name", "Recipient"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["address", "Address"],
  ["address2", "Address line 2"],
  ["city", "City"],
  ["state", "State / province"],
  ["postal", "Postal code"],
  ["country", "Country"],
];

function shippingOf(row: Row): Record<string, unknown> {
  const value = row?.shipping;
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function customerName(row: Row): string {
  const shipping = shippingOf(row);
  return String(shipping["name"] ?? shipping["fullName"] ?? "Guest customer");
}

function customerContact(row: Row): string {
  const shipping = shippingOf(row);
  return String(shipping["email"] ?? shipping["phone"] ?? "");
}

const ORDER_COLUMNS: ColumnSpec[] = [
  { key: "order_ref", label: "Order", render: (row) => <span className="font-mono text-xs font-semibold">{String(row.order_ref ?? "—")}</span> },
  {
    key: "customer",
    label: "Customer",
    render: (row) => (
      <div className="min-w-[140px]">
        <p className="font-medium">{customerName(row)}</p>
        <p className="text-xs text-muted-foreground">{customerContact(row) || "No contact on file"}</p>
      </div>
    ),
  },
  { key: "quantity", label: "Qty", render: (row) => String(row.quantity ?? 1) },
  { key: "total_amount", label: "Total", render: (row) => money(Number(row.total_amount ?? 0)) },
  {
    key: "payment_status",
    label: "Payment",
    render: (row) => <QuickStatus table="product_orders" row={row} field="payment_status" options={PAYMENT_STATUS} label="Payment status" />,
  },
  {
    key: "status",
    label: "Fulfilment",
    render: (row) => <QuickStatus table="product_orders" row={row} field="status" options={ORDER_STATUS} label="Order status" />,
  },
  { key: "tracking_number", label: "Tracking", render: (row) => <span className="font-mono text-xs">{String(row.tracking_number ?? "—")}</span> },
  { key: "created_at", label: "Ordered", render: (row) => <span className="text-xs text-muted-foreground">{dateTime(row.created_at)}</span> },
];

export const ORDER_FIELDS = [
  { key: "status", label: "Fulfilment status", type: "select" as const, options: ORDER_STATUS },
  { key: "payment_status", label: "Payment status", type: "select" as const, options: PAYMENT_STATUS },
  { key: "tracking_number", label: "Tracking number" },
  { key: "payment_method", label: "Payment method" },
  { key: "payment_reference", label: "Payment reference" },
  { key: "adminNote", label: "Internal note", type: "textarea" as const, full: true },
];

/** Shop order table with a full order-detail view and inline status controls. */
export function OrdersPanel() {
  const [viewing, setViewing] = useState<Row | null>(null);
  const products = useRows("products");
  const productRows = products.data ?? [];

  const productName = (id: unknown) => {
    const found = productRows.find((product) => String(product.id) === String(id));
    return found ? String(found.name ?? "Product") : "Product removed from catalogue";
  };

  return (
    <>
      <CrudPanel
        table="product_orders"
        title="Orders"
        description="Open any order for the full detail — customer, items, delivery address, payment and tracking. Status changes here appear in the customer's order history."
        order={{ column: "created_at", ascending: false }}
        fields={ORDER_FIELDS}
        columns={ORDER_COLUMNS}
        searchKeys={["order_ref", "tracking_number", "payment_reference", "status", "payment_status"]}
        filters={[
          { key: "status", label: "Fulfilment", options: ORDER_STATUS },
          { key: "payment_status", label: "Payment", options: PAYMENT_STATUS },
        ]}
        canCreate={false}
        canDelete={false}
        toForm={(row) => ({ ...row, adminNote: shippingOf(row)["adminNote"] ?? "" })}
        toPayload={(values, row) => {
          const { adminNote, ...rest } = values;
          return { ...rest, shipping: { ...shippingOf(row), adminNote } };
        }}
        rowActions={(row) => (
          <Button size="sm" variant="ghost" onClick={() => setViewing(row)} title="View order details">
            <Eye className="h-3.5 w-3.5" /> View
          </Button>
        )}
        emptyLabel="No orders yet."
      />
      {viewing && <OrderDetail order={viewing} productName={productName} onClose={() => setViewing(null)} />}
    </>
  );
}

/** Full order view: items, customer, shipping, payment and editable fulfilment state. */
function OrderDetail({ order, productName, onClose }: { order: Row; productName: (id: unknown) => string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const shipping = shippingOf(order);
  const [status, setStatus] = useState(String(order.status ?? ""));
  const [paymentStatus, setPaymentStatus] = useState(String(order.payment_status ?? ""));
  const [tracking, setTracking] = useState(String(order.tracking_number ?? ""));
  const [busy, setBusy] = useState(false);

  const quantity = Number(order.quantity ?? 1);
  const total = Number(order.total_amount ?? 0);
  const unit = order.unit_price == null ? total / Math.max(quantity, 1) : Number(order.unit_price);
  const extraAddress = Object.entries(shipping).filter(
    ([key, value]) => !ADDRESS_FIELDS.some(([known]) => known === key) && key !== "adminNote" && value != null && String(value).trim() !== "",
  );
  const dirty = status !== String(order.status ?? "") || paymentStatus !== String(order.payment_status ?? "") || tracking !== String(order.tracking_number ?? "");

  async function save() {
    setBusy(true);
    try {
      const payload = { status, payment_status: paymentStatus, tracking_number: tracking.trim() || null };
      await updateRow("product_orders", order.id, payload);
      await logActivity("product_orders.update", { id: order.id, ...payload });
      await queryClient.invalidateQueries({ queryKey: ["admin", "product_orders"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-summary"] });
      toast.success("Order updated");
      onClose();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      title={`Order ${String(order.order_ref ?? order.id)}`}
      description={`Placed ${dateTime(order.created_at)}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Pill>{String(status || "No status")}</Pill>
          <Pill>{String(paymentStatus || "No payment status")}</Pill>
          <span className="text-xs text-muted-foreground">{quantity} item{quantity === 1 ? "" : "s"} · {money(total)}</span>
        </div>

        <div className="rounded-lg border border-border">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Package className="h-3.5 w-3.5" /> Items
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-3 py-2 font-semibold">Product</th>
                <th className="px-3 py-2 font-semibold">Variant</th>
                <th className="px-3 py-2 text-right font-semibold">Qty</th>
                <th className="px-3 py-2 text-right font-semibold">Unit</th>
                <th className="px-3 py-2 text-right font-semibold">Line</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="px-3 py-2 font-medium">{productName(order.product_id)}</td>
                <td className="px-3 py-2 text-muted-foreground">{String(order.variant ?? "—")}</td>
                <td className="px-3 py-2 text-right tabular-nums">{quantity}</td>
                <td className="px-3 py-2 text-right tabular-nums">{money(unit)}</td>
                <td className="px-3 py-2 text-right tabular-nums font-semibold">{money(total)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Delivery address</p>
            <div className="mt-2 space-y-0.5 text-sm">
              {ADDRESS_FIELDS.map(([key, label]) => {
                const value = shipping[key];
                if (value == null || String(value).trim() === "") return null;
                return (
                  <p key={key}>
                    <span className="text-muted-foreground">{label}: </span>
                    {String(value)}
                  </p>
                );
              })}
              {extraAddress.map(([key, value]) => (
                <p key={key}>
                  <span className="text-muted-foreground">{key}: </span>
                  {String(value)}
                </p>
              ))}
              {ADDRESS_FIELDS.every(([key]) => !shipping[key]) && extraAddress.length === 0 && (
                <p className="text-muted-foreground">No delivery address captured.</p>
              )}
            </div>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Payment</p>
            <div className="mt-2 space-y-0.5 text-sm">
              <p><span className="text-muted-foreground">Method: </span>{String(order.payment_method ?? "—")}</p>
              <p className="break-all"><span className="text-muted-foreground">Reference: </span>{String(order.payment_reference ?? "—")}</p>
              <p><span className="text-muted-foreground">Account: </span>{String(order.user_id ?? "Guest checkout")}</p>
              {String(shipping["adminNote"] ?? "").trim() !== "" && (
                <p><span className="text-muted-foreground">Internal note: </span>{String(shipping["adminNote"])}</p>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border p-3">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Truck className="h-3.5 w-3.5" /> Update fulfilment
          </p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Fulfilment status</span>
              <Select value={status} onChange={setStatus} options={ORDER_STATUS} placeholder="Select status" />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Payment status</span>
              <Select value={paymentStatus} onChange={setPaymentStatus} options={PAYMENT_STATUS} placeholder="Select payment status" />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Tracking number</span>
              <TextInput value={tracking} onChange={(event) => setTracking(event.target.value)} placeholder="Courier tracking reference" />
            </label>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Close</Button>
            <Button busy={busy} disabled={!dirty} onClick={save}>Save changes</Button>
          </div>
        </div>

        <Notice title="Statuses are visible to the customer" tone="info">
          Fulfilment and payment changes appear in the customer's account order history. Marking an order Paid does not capture money — verify the reference first.
        </Notice>
      </div>
    </Modal>
  );
}
