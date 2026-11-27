import { CreditCard, Wallet } from "lucide-react";
import { PAYMENT_STATUS_OPTIONS, useSiteSetting, type Row } from "@/lib/admin";
import { dateTime, money } from "@/lib/format";
import { AdminPage, CrudPanel, ListEditor, Notice, Panel, Pill, type ColumnSpec, type FieldSpec } from "../ui";
import { QuickStatus, useRows } from "./common";

const PAYMENT_DEFAULTS = {
  methods: [] as Row[],
  instructions: "Send the exact amount, then submit the reference number on the reservation page.",
  confirmationNote: "Payments are only marked Paid after the finance team verifies the reference.",
};

const METHOD_FIELDS: FieldSpec[] = [
  { key: "name", label: "Method", required: true, placeholder: "GCash" },
  { key: "accountName", label: "Account name" },
  { key: "accountNumber", label: "Account / mobile number" },
  { key: "referenceHint", label: "Reference format hint", placeholder: "13-digit GCash reference" },
  { key: "status", label: "Status", type: "select", options: ["Active", "Inactive"] },
  { key: "instructions", label: "Customer instructions", type: "textarea" },
];

const METHOD_COLUMNS: ColumnSpec[] = [
  { key: "name", label: "Method", render: (row) => <span className="font-medium">{String(row.name ?? "—")}</span> },
  { key: "accountName", label: "Account name" },
  { key: "accountNumber", label: "Number" },
  { key: "status", label: "Status", render: (row) => <Pill>{String(row.status ?? "Active")}</Pill> },
];

export function PaymentsSection() {
  const payments = useSiteSetting("admin.payments", PAYMENT_DEFAULTS);
  const ticketOrders = useRows("ticket_orders", { column: "created_at", ascending: false });
  const productOrders = useRows("product_orders", { column: "created_at", ascending: false });
  const events = useRows("tour_events");

  const reservations = ticketOrders.data ?? [];
  const orders = productOrders.data ?? [];
  const eventRows = events.data ?? [];

  const pending = reservations.filter((row) => /pending|processing|awaiting/i.test(String(row.payment_status ?? "")));
  const confirmed = reservations.filter((row) => String(row.payment_status ?? "").toLowerCase() === "paid");

  const reservationColumns: ColumnSpec[] = [
    { key: "ticket_code", label: "Reservation", render: (row) => <span className="font-mono text-xs font-semibold">{String(row.ticket_code ?? "—")}</span> },
    { key: "customer_name", label: "Customer", render: (row) => <div><p className="font-medium">{String(row.customer_name ?? "—")}</p><p className="text-xs text-muted-foreground">{String(row.customer_email ?? "")}</p></div> },
    { key: "event_id", label: "Event", render: (row) => String(eventRows.find((event) => event.id === row.event_id)?.event_name ?? "—") },
    { key: "total_amount", label: "Amount", render: (row) => money(Number(row.total_amount ?? 0)) },
    { key: "payment_method", label: "Method", render: (row) => String(row.payment_method ?? "—") },
    { key: "payment_reference", label: "Reference", render: (row) => <span className="font-mono text-xs">{String(row.payment_reference ?? "—")}</span> },
    { key: "payment_status", label: "Status", render: (row) => <QuickStatus table="ticket_orders" row={row} field="payment_status" options={PAYMENT_STATUS_OPTIONS} label="Payment status" /> },
    { key: "created_at", label: "Created", render: (row) => <span className="text-xs text-muted-foreground">{dateTime(row.created_at)}</span> },
  ];

  const orderColumns: ColumnSpec[] = [
    { key: "order_ref", label: "Order", render: (row) => <span className="font-mono text-xs font-semibold">{String(row.order_ref ?? "—")}</span> },
    { key: "total_amount", label: "Amount", render: (row) => money(Number(row.total_amount ?? 0)) },
    { key: "payment_method", label: "Method" },
    { key: "payment_reference", label: "Reference", render: (row) => <span className="font-mono text-xs">{String(row.payment_reference ?? "—")}</span> },
    { key: "payment_status", label: "Status", render: (row) => <QuickStatus table="product_orders" row={row} field="payment_status" options={PAYMENT_STATUS_OPTIONS} label="Payment status" /> },
    { key: "created_at", label: "Created", render: (row) => <span className="text-xs text-muted-foreground">{dateTime(row.created_at)}</span> },
  ];

  return (
    <AdminPage
      eyebrow="Finance"
      title="Payment Management"
      description="Configure the payment methods customers can use and verify every reference before a payment becomes successful."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Panel title="Awaiting verification">
          <p className="font-display text-2xl">{pending.length}</p>
          <p className="text-xs text-muted-foreground">Reservations with an open payment</p>
        </Panel>
        <Panel title="Confirmed payments">
          <p className="font-display text-2xl text-success">{confirmed.length}</p>
          <p className="text-xs text-muted-foreground">{money(confirmed.reduce((total, row) => total + Number(row.total_amount ?? 0), 0))} verified</p>
        </Panel>
        <Panel title="Active methods">
          <p className="font-display text-2xl">{payments.value.methods.filter((method) => String(method.status ?? "Active") === "Active").length}</p>
          <p className="text-xs text-muted-foreground">Shown on the reservation checkout</p>
        </Panel>
      </div>

      <Notice title="No automatic success" tone="warning">
        A payment only becomes <strong>Paid</strong> when an administrator verifies the reference here. Customers can submit a reference, but cannot mark it confirmed.
      </Notice>

      <ListEditor
        title="Payment methods"
        description="Add GCash, Maya, bank transfer or any other method. Stored in site_settings (admin.payments)."
        items={payments.value.methods}
        onChange={(items) => payments.save({ ...payments.value, methods: items })}
        fields={METHOD_FIELDS}
        columns={METHOD_COLUMNS}
        searchKeys={["name", "accountName", "status"]}
        defaults={{ status: "Active" }}
        addLabel="Add payment method"
        emptyLabel="No payment methods configured"
        note={
          <div className="space-y-3">
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customer instructions</label>
            <textarea
              defaultValue={payments.value.instructions}
              onBlur={(event) => payments.save({ ...payments.value, instructions: event.target.value }).catch(() => undefined)}
              className="min-h-[70px] w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
        }
      />

      <Panel title="Reservation payments" description="Verify the reference, then set the status. Use Awaiting Confirmation while checking with the provider.">
        {reservations.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No reservation payments yet.</p>
        ) : (
          <PaymentsTable columns={reservationColumns} rows={reservations} />
        )}
      </Panel>

      <Panel title="Merchandise payments" description="Shop orders use the same verification rule.">
        {orders.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No merchandise orders yet.</p>
        ) : (
          <PaymentsTable columns={orderColumns} rows={orders} />
        )}
      </Panel>

      <Panel title="Where customers see this" description="The reservation checkout lists active methods with the account details you saved.">
        <ul className="grid gap-2 sm:grid-cols-2">
          {payments.value.methods.map((method) => (
            <li key={String(method.id)} className="flex items-start gap-2 rounded-lg border border-border px-3 py-2 text-sm">
              {String(method.name ?? "").toLowerCase().includes("bank") ? <Wallet className="mt-0.5 h-4 w-4 text-muted-foreground" /> : <CreditCard className="mt-0.5 h-4 w-4 text-muted-foreground" />}
              <div>
                <p className="font-medium">{String(method.name ?? "Method")}</p>
                <p className="text-xs text-muted-foreground">{[method.accountName, method.accountNumber].filter(Boolean).join(" · ") || "No account details yet"}</p>
              </div>
            </li>
          ))}
          {payments.value.methods.length === 0 && <li className="text-sm text-muted-foreground">Add a method so customers can pay.</li>}
        </ul>
      </Panel>
    </AdminPage>
  );
}

function PaymentsTable({ columns, rows }: { columns: ColumnSpec[]; rows: Row[] }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
            {columns.map((column) => (
              <th key={column.key} className="px-2 py-2 font-semibold">{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={String(row.id)} className="border-b border-border/60 last:border-0">
              {columns.map((column) => (
                <td key={column.key} className="px-2 py-2.5">
                  {column.render ? column.render(row) : String(row[column.key] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
