import { TICKET_CATEGORIES, type Row } from "@/lib/admin";
import { money } from "@/lib/format";
import { AdminPage, CrudPanel, Notice, Pill, type ColumnSpec, type FieldSpec } from "../ui";
import { useRows } from "./common";

const SALE_TYPES = ["Presale", "Membership Presale", "Regular Sale", "General Sale"];

const FIELDS: FieldSpec[] = [
  { key: "name", label: "Category name", required: true, placeholder: "VIP Standing" },
  { key: "event", label: "Event", type: "select", required: true, hint: "Events come from Events Management." },
  { key: "category", label: "Ticket category", type: "select", options: TICKET_CATEGORIES, required: true },
  { key: "price", label: "Price", type: "number", step: "0.01", required: true },
  { key: "available_quantity", label: "Allocation / available quantity", type: "number", step: "1" },
  { key: "saleType", label: "Sale type", type: "select", options: SALE_TYPES },
  { key: "slug", label: "URL slug" },
  { key: "description", label: "Description / perks", type: "textarea", full: true },
];

export function TicketsSection() {
  const events = useRows("tour_events", { column: "event_date", ascending: true });
  const eventRows = events.data ?? [];
  const eventNames = eventRows.map((event) => String(event.event_name ?? "")).filter(Boolean);

  const nameToId = new Map(eventRows.map((event) => [String(event.event_name ?? ""), event.id]));
  const idToName = new Map(eventRows.map((event) => [event.id, String(event.event_name ?? "")]));

  const COLUMNS: ColumnSpec[] = [
    { key: "name", label: "Category", render: (row) => <span className="font-medium">{String(row.name ?? "—")}</span> },
    { key: "event_id", label: "Event", render: (row) => String(idToName.get(row.event_id) ?? "—") },
    { key: "category", label: "Type", render: (row) => <Pill>{String(row.payload?.category ?? "General Admission")}</Pill> },
    { key: "price", label: "Price", render: (row) => money(Number(row.price ?? 0)) },
    { key: "available_quantity", label: "Allocation", render: (row) => (row.available_quantity == null ? "—" : Number(row.available_quantity).toLocaleString()) },
    { key: "saleType", label: "Sale", render: (row) => String(row.payload?.saleType ?? "Regular Sale") },
  ];

  return (
    <AdminPage
      eyebrow="Ticketing"
      title="Ticket Management"
      description="Categories and prices per concert: General Admission, VIP, VVIP, Presale, Membership Presale and Regular Sale."
    >
      {eventRows.length === 0 && (
        <Notice title="Create an event first" tone="warning">
          Ticket categories must belong to an event. Add a concert in Events Management, then return here.
        </Notice>
      )}

      <CrudPanel
        table="ticket_types"
        title="Ticket categories"
        description="Allocation limits what customers can reserve per category; leave empty for unlimited."
        fields={FIELDS}
        columns={COLUMNS}
        searchKeys={["name", "slug"]}
        defaults={{ category: "General Admission", saleType: "Regular Sale", price: 0 }}
        canCreate={eventRows.length > 0}
        toForm={(row) => ({
          ...row,
          event: String(idToName.get(row.event_id) ?? ""),
          category: row.payload?.category ?? "General Admission",
          saleType: row.payload?.saleType ?? "Regular Sale",
          description: row.payload?.description ?? "",
        })}
        toPayload={(values, row) => {
          const { event, category, saleType, description, ...rest } = values;
          return {
            ...rest,
            price: Number(values.price ?? 0),
            available_quantity: values.available_quantity === "" || values.available_quantity == null ? null : Number(values.available_quantity),
            event_id: nameToId.get(String(event)) ?? row?.event_id ?? null,
            payload: { ...(row?.payload ?? {}), category, saleType, description },
          };
        }}
        createLabel="Add ticket category"
        emptyLabel="No ticket categories yet."
        invalidateKeys={["events"]}
      />
    </AdminPage>
  );
}
