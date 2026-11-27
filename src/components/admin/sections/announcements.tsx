import { Megaphone } from "lucide-react";
import { dateTime } from "@/lib/format";
import { AdminPage, CrudPanel, Notice, Pill, type ColumnSpec, type FieldSpec } from "../ui";

const CATEGORIES = ["General", "Tour", "Release", "Merch", "Membership", "Urgent"];
const STATUSES = ["Published", "Draft", "Unpublished"];

const FIELDS: FieldSpec[] = [
  { key: "title", label: "Headline", required: true },
  { key: "category", label: "Category", type: "select", options: CATEGORIES },
  { key: "Status", label: "Publication status", type: "select", options: STATUSES },
  { key: "published_at", label: "Publish date and time", type: "datetime" },
  { key: "image_url", label: "Announcement image", type: "image" },
  { key: "content", label: "Announcement body", type: "textarea", required: true, full: true },
];

const COLUMNS: ColumnSpec[] = [
  {
    key: "title",
    label: "Announcement",
    render: (row) => (
      <div className="flex items-start gap-2">
        <Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <div>
          <p className="font-medium">{String(row.title ?? "—")}</p>
          <p className="line-clamp-1 text-xs text-muted-foreground">{String(row.content ?? "")}</p>
        </div>
      </div>
    ),
  },
  { key: "category", label: "Category", render: (row) => <Pill>{String(row.category ?? "General")}</Pill> },
  { key: "Status", label: "Status", render: (row) => <Pill tone={String(row.Status) === "Published" ? "success" : "neutral"}>{String(row.Status ?? "Draft")}</Pill> },
  { key: "published_at", label: "Published", render: (row) => <span className="text-xs text-muted-foreground">{dateTime(row.published_at)}</span> },
];

export function AnnouncementsSection() {
  return (
    <AdminPage eyebrow="Communication" title="Announcements" description="Publish news to the fan portal. Drafts are saved but not visible to fans.">
      <Notice title="Publish, unpublish, edit or delete" tone="info">
        Set the publication status to <strong>Published</strong> to show an announcement on the site. Published dates appear in the fan feed.
      </Notice>

      <CrudPanel
        table="Announcement"
        title="All announcements"
        order={{ column: "published_at", ascending: false }}
        fields={FIELDS}
        columns={COLUMNS}
        searchKeys={["title", "content", "category", "Status"]}
        filters={[
          { key: "Status", label: "Status", options: STATUSES },
          { key: "category", label: "Category", options: CATEGORIES },
        ]}
        defaults={{ Status: "Draft", category: "General", published_at: new Date().toISOString().slice(0, 16) }}
        toPayload={(values) => ({ ...values, published_at: values.published_at || new Date().toISOString() })}
        createLabel="New announcement"
        emptyLabel="No announcements yet."
        invalidateKeys={["announcements"]}
      />
    </AdminPage>
  );
}
