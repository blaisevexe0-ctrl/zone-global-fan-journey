import { useState } from "react";
import { ClipboardList, Eye } from "lucide-react";
import { RESERVATION_STATUS_OPTIONS, type Row } from "@/lib/admin";
import { dateTime, money } from "@/lib/format";
import { AdminPage, CrudPanel, Modal, Notice, Pill, type ColumnSpec, type FieldSpec } from "../ui";
import { QuickStatus, useRows } from "./common";

const FIELDS: FieldSpec[] = [
  { key: "customer_name", label: "Customer name", required: true },
  { key: "customer_email", label: "Customer email", type: "email", required: true },
  { key: "quantity", label: "Tickets", type: "number", step: "1" },
  { key: "application_status", label: "Reservation status", type: "select", options: RESERVATION_STATUS_OPTIONS },
  { key: "payment_status", label: "Payment status", type: "select", options: ["Pending", "Processing", "Awaiting Confirmation", "Paid", "Failed", "Cancelled", "Refunded"] },
  { key: "payment_method", label: "Payment method" },
  { key: "payment_reference", label: "Payment reference" },
  { key: "adminNote", label: "Admin note", type: "textarea", full: true },
];

export function ReservationsSection() {
  const [selected, setSelected] = useState<Row | null>(null);
  const events = useRows("tour_events");
  const types = useRows("ticket_types");
  const eventRows = events.data ?? [];
  const typeRows = types.data ?? [];

  const eventName = (id: unknown) => String(eventRows.find((event) => event.id === id)?.event_name ?? "—");
  const typeName = (id: unknown) => {
    const found = typeRows.find((type) => type.id === id);
    if (!found) return "—";
    const category = found.payload?.category ? ` · ${found.payload.category}` : "";
    return `${found.name}${category}`;
  };

  const COLUMNS: ColumnSpec[] = [
    {
      key: "ticket_code",
      label: "Reference",
      render: (row) => <span className="font-mono text-xs font-semibold">{String(row.ticket_code ?? "—")}</span>,
    },
    {
      key: "customer_name",
      label: "Customer",
      render: (row) => (
        <div>
          <p className="font-medium">{String(row.customer_name ?? "—")}</p>
          <p className="text-xs text-muted-foreground">{String(row.customer_email ?? "")}</p>
        </div>
      ),
    },
    { key: "event_id", label: "Event", render: (row) => eventName(row.event_id) },
    { key: "ticket_type_id", label: "Ticket", render: (row) => typeName(row.ticket_type_id) },
    { key: "quantity", label: "Qty", render: (row) => String(row.quantity ?? 1) },
    { key: "total_amount", label: "Total", render: (row) => money(Number(row.total_amount ?? 0)) },
    {
      key: "application_status",
      label: "Reservation",
      render: (row) => <QuickStatus table="ticket_orders" row={row} field="application_status" options={RESERVATION_STATUS_OPTIONS} label="Reservation status" />,
    },
    {
      key: "payment_status",
      label: "Payment",
      render: (row) => <QuickStatus table="ticket_orders" row={row} field="payment_status" options={["Pending", "Processing", "Awaiting Confirmation", "Paid", "Failed", "Cancelled", "Refunded"]} label="Payment status" />,
    },
    { key: "created_at", label: "Reserved", render: (row) => <span className="text-xs text-muted-foreground">{dateTime(row.created_at)}</span> },
  ];

  return (
    <AdminPage
      eyebrow="Ticketing"
      title="Reservations"
      description="Review every reservation, approve or reject it, and record the payment decision. Nothing is marked paid automatically."
    >
      <Notice title="Approval is a manual decision" tone="info">
        Approving a reservation confirms the seats. Payment status only becomes <strong>Paid</strong> after you verify the payment reference.
      </Notice>

      <CrudPanel
        table="ticket_orders"
        title="All reservations"
        description="Customers create reservations on the public ticketing page; admins manage them here."
        order={{ column: "created_at", ascending: false }}
        fields={FIELDS}
        columns={COLUMNS}
        searchKeys={["customer_name", "customer_email", "ticket_code", "payment_reference", "payment_method"]}
        filters={[
          { key: "application_status", label: "Reservation", options: RESERVATION_STATUS_OPTIONS },
          { key: "payment_status", label: "Payment", options: ["Pending", "Processing", "Awaiting Confirmation", "Paid", "Failed", "Cancelled", "Refunded"] },
        ]}
        canCreate={false}
        defaults={{}}
        toForm={(row) => ({ ...row, adminNote: row.payload?.adminNote ?? "" })}
        toPayload={(values, row) => {
          const { adminNote, ...rest } = values;
          return { ...rest, quantity: Number(values.quantity ?? 1), payload: { ...(row?.payload ?? {}), adminNote } };
        }}
        emptyLabel="No reservations yet."
        rowActions={(row) => (
          <button type="button" onClick={() => setSelected(row)} className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-semibold uppercase tracking-wider hover:bg-secondary">
            <Eye className="h-3 w-3" /> View
          </button>
        )}
      />

      <Modal open={Boolean(selected)} title="Reservation detail" description={selected ? String(selected.ticket_code ?? "") : undefined} onClose={() => setSelected(null)}>
        {selected && (
          <div className="space-y-3 text-sm">
            <div className="grid gap-2 sm:grid-cols-2">
              <Detail label="Customer" value={String(selected.customer_name ?? "—")} />
              <Detail label="Email" value={String(selected.customer_email ?? "—")} />
              <Detail label="Event" value={eventName(selected.event_id)} />
              <Detail label="Ticket" value={typeName(selected.ticket_type_id)} />
              <Detail label="Quantity" value={String(selected.quantity ?? 1)} />
              <Detail label="Total" value={money(Number(selected.total_amount ?? 0))} />
              <Detail label="Payment method" value={String(selected.payment_method ?? "—")} />
              <Detail label="Payment reference" value={String(selected.payment_reference ?? "—")} />
              <Detail label="Reservation status" value={<Pill>{String(selected.application_status ?? "Pending")}</Pill>} />
              <Detail label="Payment status" value={<Pill>{String(selected.payment_status ?? "Pending")}</Pill>} />
              <Detail label="Created" value={dateTime(selected.created_at)} />
              <Detail label="Updated" value={dateTime(selected.updated_at)} />
            </div>
            {selected.payload?.adminNote && <Detail label="Admin note" value={String(selected.payload.adminNote)} />}
            <div>
              <p className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground">Submitted customer data</p>
              <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-secondary/40 p-3 text-[11px] leading-relaxed">
                {JSON.stringify(selected.payload ?? {}, null, 2)}
              </pre>
            </div>
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <ClipboardList className="h-3.5 w-3.5" /> Update statuses from the table row to keep an audit trail.
            </p>
          </div>
        )}
      </Modal>
    </AdminPage>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}
