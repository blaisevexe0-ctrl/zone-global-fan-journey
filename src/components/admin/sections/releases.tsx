import { Disc3 } from "lucide-react";
import type { Row } from "@/lib/admin";
import { dateTime } from "@/lib/format";
import { AdminPage, CrudPanel, Notice, Pill, type ColumnSpec, type FieldSpec } from "../ui";
import { useQueryClient } from "@tanstack/react-query";
import { autoPublish, autoUnpublish, draftFromRow, looksPublished } from "@/lib/publish";

const TYPES = ["Single", "Album", "EP", "Mixtape", "OST", "Live", "Remix"];
const STATUSES = ["Draft", "Scheduled", "Published", "Unpublished"];

const FIELDS: FieldSpec[] = [
  { key: "title", label: "Release title", required: true },
  { key: "release_type", label: "Type", type: "select", options: TYPES },
  { key: "release_date", label: "Release date", type: "date", required: true },
  { key: "status", label: "Publication status", type: "select", options: STATUSES },
  { key: "cover_url", label: "Cover image", type: "image" },
  { key: "mv_url", label: "Music video URL" },
  { key: "tracklist", label: "Tracklist", type: "textarea", hint: "One track per line" },
  { key: "streamingText", label: "Streaming links", type: "textarea", hint: "One per line: Platform | https://link" },
  { key: "credits", label: "Credits", type: "textarea" },
  { key: "description", label: "Description", type: "textarea", full: true },
];

const COLUMNS: ColumnSpec[] = [
  {
    key: "title",
    label: "Release",
    render: (row) => (
      <div className="flex items-center gap-2">
        {row.cover_url ? <img src={String(row.cover_url)} alt="" className="h-8 w-8 rounded object-cover" /> : <span className="grid h-8 w-8 place-items-center rounded bg-secondary"><Disc3 className="h-3.5 w-3.5" /></span>}
        <div>
          <p className="font-medium">{String(row.title ?? "—")}</p>
          <p className="text-xs text-muted-foreground">{String(row.release_type ?? "Single")}</p>
        </div>
      </div>
    ),
  },
  { key: "release_date", label: "Release date", render: (row) => dateTime(row.release_date) },
  { key: "status", label: "Status", render: (row) => <Pill>{String(row.status ?? "Draft")}</Pill> },
];

function parseLinks(raw: string): Row {
  const links: Row = {};
  for (const line of String(raw ?? "").split("\n")) {
    const [label, url] = line.split("|").map((part) => part.trim());
    if (label && url) links[label] = url;
  }
  return links;
}

export function ReleasesSection() {
  const queryClient = useQueryClient();

  return (
    <AdminPage eyebrow="Catalogue" title="Music Releases" description="Singles, albums and videos with covers, release dates, tracklists and streaming links.">
      <Notice title="Publishing is explicit" tone="info">
        Releases marked <strong>Published</strong> appear on the public music page. Drafts stay hidden.
      </Notice>

      <CrudPanel
        table="releases"
        title="Discography"
        order={{ column: "release_date", ascending: false }}
        fields={FIELDS}
        columns={COLUMNS}
        searchKeys={["title", "release_type", "status"]}
        filters={[{ key: "status", label: "Status", options: STATUSES }]}
        defaults={{ release_type: "Single", status: "Draft" }}
        toForm={(row) => ({
          ...row,
          streamingText: row.streaming_links
            ? Object.entries(row.streaming_links as Row).map(([label, url]) => `${label} | ${url}`).join("\n")
            : "",
        })}
        toPayload={(values, row) => {
          const { streamingText, ...rest } = values;
          return { ...rest, streaming_links: parseLinks(streamingText), status: values.status ?? row?.status ?? "Draft" };
        }}
        createLabel="Add release"
        emptyLabel="No releases yet."
        invalidateKeys={["releases"]}
        onSaved={async (row) => {
          // Publishing a release creates exactly one feed post for it; drafts and
          // unpublished releases hide it again instead of leaving a stale entry.
          const status = String(row.status ?? "Draft");
          const draft = looksPublished(status) ? draftFromRow("releases", row) : null;
          if (draft) await autoPublish(draft);
          else await autoUnpublish("releases", String(row.id));
          await queryClient.invalidateQueries({ queryKey: ["community"] });
        }}
      />
    </AdminPage>
  );
}
