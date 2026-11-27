import { useState } from "react";
import { FileText, Save } from "lucide-react";
import { toast } from "sonner";
import { useSiteSetting, type Row } from "@/lib/admin";
import { errMsg } from "@/lib/db";
import { AdminPage, Button, ListEditor, Notice, Panel, RecordForm, type ColumnSpec, type FieldSpec } from "../ui";

const HERO_DEFAULTS = { eyebrow: "ZONÉ BOY", title: "Global Fan Journey", subtitle: "", ctaLabel: "Explore the tour", ctaHref: "/tour", image: "" };
const ABOUT_DEFAULTS = { heading: "About ZONÉ", body: "", mission: "" };
const CONTACT_DEFAULTS = { email: "management@cmentertainment.com", phone: "", address: "", hours: "" };

const SOCIAL_FIELDS: FieldSpec[] = [
  { key: "platform", label: "Platform", required: true, placeholder: "Instagram" },
  { key: "url", label: "Profile URL", required: true, placeholder: "https://instagram.com/..." },
  { key: "handle", label: "Handle" },
  { key: "status", label: "Status", type: "select", options: ["Active", "Hidden"] },
];

const SOCIAL_COLUMNS: ColumnSpec[] = [
  { key: "platform", label: "Platform", render: (row) => <span className="font-medium">{String(row.platform ?? "—")}</span> },
  { key: "handle", label: "Handle" },
  { key: "url", label: "URL", render: (row) => <span className="block max-w-[260px] truncate text-xs text-muted-foreground">{String(row.url ?? "")}</span> },
  { key: "status", label: "Status" },
];

export function ContentSection() {
  const hero = useSiteSetting("admin.content.hero", HERO_DEFAULTS);
  const about = useSiteSetting("admin.content.about", ABOUT_DEFAULTS);
  const contact = useSiteSetting("admin.content.contact", CONTACT_DEFAULTS);
  const socials = useSiteSetting("admin.content.socials", { items: [] as Row[] });
  const [editing, setEditing] = useState<string | null>(null);

  async function save(key: "hero" | "about" | "contact", values: Row) {
    const store = key === "hero" ? hero : key === "about" ? about : contact;
    try {
      await store.save({ ...(store.value as Row), ...values });
      setEditing(null);
      toast.success("Content saved");
    } catch (error) {
      toast.error(errMsg(error));
    }
  }

  return (
    <AdminPage
      eyebrow="Website"
      title="Website Content Management"
      description="Control the hero, about section, contact details and social links used across the public site."
    >
      <Notice title="Changes save immediately" tone="info">
        Content is stored in Supabase site_settings and is available to the site right away. Only published sections appear to visitors.
      </Notice>

      <Panel title="Homepage hero" description="The first thing fans see." actions={<Button size="sm" variant="outline" onClick={() => setEditing(editing === "hero" ? null : "hero")}>{editing === "hero" ? "Close" : "Edit hero"}</Button>}>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <Line label="Eyebrow" value={hero.value.eyebrow} />
          <Line label="Title" value={hero.value.title} />
          <Line label="Subtitle" value={hero.value.subtitle} />
          <Line label="Button" value={`${hero.value.ctaLabel} → ${hero.value.ctaHref}`} />
        </div>
        {editing === "hero" && (
          <div className="mt-4 border-t border-border pt-4">
            <RecordForm
              fields={[
                { key: "eyebrow", label: "Eyebrow" },
                { key: "title", label: "Title", required: true },
                { key: "subtitle", label: "Subtitle", type: "textarea" },
                { key: "ctaLabel", label: "Button label" },
                { key: "ctaHref", label: "Button link" },
                { key: "image", label: "Hero image", type: "image" },
              ]}
              initial={hero.value as Row}
              submitLabel="Save hero"
              onSubmit={(values) => save("hero", values)}
              onCancel={() => setEditing(null)}
            />
          </div>
        )}
      </Panel>

      <Panel title="About section" description="Artist story and mission copy." actions={<Button size="sm" variant="outline" onClick={() => setEditing(editing === "about" ? null : "about")}>{editing === "about" ? "Close" : "Edit about"}</Button>}>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <Line label="Heading" value={about.value.heading} />
          <Line label="Mission" value={about.value.mission} />
          <Line label="Body" value={about.value.body} />
        </div>
        {editing === "about" && (
          <div className="mt-4 border-t border-border pt-4">
            <RecordForm
              fields={[
                { key: "heading", label: "Heading", required: true },
                { key: "mission", label: "Mission statement", type: "textarea" },
                { key: "body", label: "About body", type: "textarea" },
              ]}
              initial={about.value as Row}
              submitLabel="Save about"
              onSubmit={(values) => save("about", values)}
              onCancel={() => setEditing(null)}
            />
          </div>
        )}
      </Panel>

      <Panel title="Contact details" description="Shown in the footer and contact page." actions={<Button size="sm" variant="outline" onClick={() => setEditing(editing === "contact" ? null : "contact")}>{editing === "contact" ? "Close" : "Edit contact"}</Button>}>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <Line label="Email" value={contact.value.email} />
          <Line label="Phone" value={contact.value.phone} />
          <Line label="Address" value={contact.value.address} />
          <Line label="Hours" value={contact.value.hours} />
        </div>
        {editing === "contact" && (
          <div className="mt-4 border-t border-border pt-4">
            <RecordForm
              fields={[
                { key: "email", label: "Email", type: "email" },
                { key: "phone", label: "Phone" },
                { key: "address", label: "Address", type: "textarea" },
                { key: "hours", label: "Support hours" },
              ]}
              initial={contact.value as Row}
              submitLabel="Save contact"
              onSubmit={(values) => save("contact", values)}
              onCancel={() => setEditing(null)}
            />
          </div>
        )}
      </Panel>

      <ListEditor
        title="Social links"
        description="Public profiles listed on the site footer."
        items={socials.value.items}
        onChange={(items) => socials.save({ ...socials.value, items })}
        fields={SOCIAL_FIELDS}
        columns={SOCIAL_COLUMNS}
        searchKeys={["platform", "handle", "status"]}
        defaults={{ status: "Active" }}
        addLabel="Add social link"
        emptyLabel="No social links yet"
      />

      <Panel title="How to apply content" description="These fields feed the public pages directly.">
        <ul className="space-y-1.5 text-sm text-muted-foreground">
          <li className="flex items-start gap-2"><FileText className="mt-0.5 h-3.5 w-3.5" /> Hero and about content drive the landing page sections.</li>
          <li className="flex items-start gap-2"><Save className="mt-0.5 h-3.5 w-3.5" /> Every save writes to Supabase immediately — no publish step is needed.</li>
        </ul>
      </Panel>
    </AdminPage>
  );
}

function Line({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="font-medium">{value || "—"}</p>
    </div>
  );
}
