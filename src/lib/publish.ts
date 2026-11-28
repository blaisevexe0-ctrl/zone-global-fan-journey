import { sb, errMsg } from "./db";
import { readSetting, writeSetting } from "./settings";
import { readOfficialEntries, tagOfficialPost } from "./community";
import { simulatedLikeBaseline } from "./simulated-likes";
import { generateNpcActivity } from "./npc";
import type { Row } from "./queries";

/* ------------------------------------------------------------------ *
 * Automatic publishing bridge (Part 4).
 * When an administrator publishes real content (release, merch, tour
 * event, artist, announcement, event) a matching community feed entry is
 * created from the actual database row. Nothing is duplicated: each
 * published record maps to exactly one feed entry, keyed by
 * "<table>:<row id>" inside community.official.
 * ------------------------------------------------------------------ */

export type PublishKind = "song" | "album" | "merch" | "tour" | "artist" | "comeback" | "news" | "event";

export const PUBLISH_LABELS: Record<PublishKind, string> = {
  song: "Music announcement",
  album: "Album release announcement",
  merch: "Shop announcement",
  tour: "Tour announcement",
  artist: "Artist post",
  comeback: "Comeback announcement",
  news: "News feed post",
  event: "Community event announcement",
};

const AUTOPUBLISH_KEY = "community.autopublish";

export type AutopublishSettings = { enabled: boolean };

export async function readAutopublish(): Promise<AutopublishSettings> {
  return readSetting<AutopublishSettings>(AUTOPUBLISH_KEY, { enabled: true });
}

export async function writeAutopublish(patch: Partial<AutopublishSettings>): Promise<AutopublishSettings> {
  const current = await readAutopublish();
  const next: AutopublishSettings = { ...current, ...patch };
  await writeSetting(AUTOPUBLISH_KEY, next);
  return next;
}

export type PublishDraft = {
  kind: PublishKind;
  refType: string;
  refId: string;
  title: string;
  body?: string | null;
  link?: string | null;
  artistId?: number | null;
  imageUrl?: string | null;
};

export function buildPostContent(draft: PublishDraft): string {
  const lines = [draft.title.trim()];
  if (draft.body?.trim()) lines.push("", draft.body.trim());
  if (draft.link?.trim()) lines.push("", draft.link.trim());
  return lines.join("\n");
}

/** What the feed entry would look like — used by the admin preview. */
export function previewPublish(draft: PublishDraft) {
  return {
    kind: draft.kind,
    label: PUBLISH_LABELS[draft.kind],
    title: draft.title,
    content: buildPostContent(draft),
    refId: `${draft.refType}:${draft.refId}`,
  };
}

export type PublishResult = { created: boolean; postId: string | null; message: string };

/**
 * Creates (or refreshes) the feed entry for a published record and asks the
 * NPC engine for simulated fan activity. Throws when Supabase refuses the
 * write so the admin sees a real error instead of a silent no-op.
 */
export async function autoPublish(draft: PublishDraft): Promise<PublishResult> {
  const settings = await readAutopublish();
  if (!settings.enabled) {
    return { created: false, postId: null, message: "Automatic publishing is turned off in Admin Settings." };
  }

  const ref = `${draft.refType}:${draft.refId}`;
  const content = buildPostContent(draft);
  const entries = await readOfficialEntries();
  const existing = entries.find((entry) => entry.refId === ref);

  if (existing) {
    const { error } = await sb
      .from("posts")
      .update({
        content,
        image_url: draft.imageUrl ?? null,
        artist_id: draft.artistId ?? null,
        status: "published",
      })
      .eq("id", existing.postId);
    if (error) throw new Error(errMsg(error));
    await runNpc(draft);
    return { created: true, postId: existing.postId, message: "Feed entry refreshed from the published content." };
  }

  const { data, error } = await sb
    .from("posts")
    .insert({
      content,
      image_url: draft.imageUrl ?? null,
      artist_id: draft.artistId ?? null,
      status: "published",
      user_id: null,
    })
    .select("id")
    .maybeSingle();
  if (error) throw new Error(errMsg(error));

  const postId = (data as { id: string } | null)?.id ?? null;
  if (!postId) throw new Error("Supabase did not return the new feed entry id.");

  await tagOfficialPost({
    postId,
    kind: draft.kind,
    title: draft.title,
    refId: ref,
    createdAt: new Date().toISOString(),
    body: draft.body ?? null,
    link: draft.link ?? null,
    imageUrl: draft.imageUrl ?? null,
    // Only new announcements get a baseline; refreshing an existing entry
    // keeps the value it was published with.
    simulatedLikes: simulatedLikeBaseline(ref),
  });

  await runNpc(draft);
  return { created: true, postId, message: "Published to the community feed." };
}

/** Hides the feed entry when the underlying record is unpublished. */
export async function autoUnpublish(refType: string, refId: string): Promise<boolean> {
  const ref = `${refType}:${refId}`;
  const entries = await readOfficialEntries();
  const entry = entries.find((item) => item.refId === ref);
  if (!entry) return false;
  const { error } = await sb.from("posts").update({ status: "hidden" }).eq("id", entry.postId);
  if (error) throw new Error(errMsg(error));
  return true;
}

async function runNpc(draft: PublishDraft): Promise<void> {
  const refType = NPC_REF_TYPE[draft.refType] ?? "announcement";
  try {
    await generateNpcActivity({
      refType,
      refId: `${draft.refType}:${draft.refId}`,
      label: draft.title,
    });
  } catch {
    // Simulated activity is best-effort: a failure here must never block publishing.
  }
}

/** The NPC engine groups activity by content type, not by admin table name. */
const NPC_REF_TYPE: Record<string, "tour" | "merch" | "artist" | "release" | "announcement"> = {
  releases: "release",
  products: "merch",
  tour_events: "tour",
  artists: "artist",
  announcements: "announcement",
  comebacks: "announcement",
  events: "announcement",
};

function firstText(row: Row, keys: string[]): string | null {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

const PUBLISHED_HINT = /published|active|live|upcoming|ongoing|sold\s*out|on\s*sale|confirmed/i;
const UNPUBLISHED_HINT = /unpublished|draft|archived|rejected|hidden|to be announced|inactive|cancelled/i;

export function looksPublished(status: unknown): boolean {
  const value = String(status ?? "");
  if (!value.trim()) return false;
  if (UNPUBLISHED_HINT.test(value)) return false;
  return PUBLISHED_HINT.test(value);
}

/** Maps an admin table row to the feed entry it should produce. */
export function draftFromRow(table: string, row: Row): PublishDraft | null {
  const rawId = row["id"];
  if (rawId === null || rawId === undefined) return null;
  const refId = String(rawId);
  const artistIdRaw = row["artist_id"];
  const artistId = typeof artistIdRaw === "number" ? artistIdRaw : artistIdRaw ? Number(artistIdRaw) : null;

  switch (table) {
    case "releases": {
      const title = firstText(row, ["title", "name", "release_title"]) ?? "New release";
      const flag = String(row["kind"] ?? row["type"] ?? row["category"] ?? "").toLowerCase();
      const kind: PublishKind = /single|song|track|video|mv/.test(flag) ? "song" : "album";
      const slug = firstText(row, ["slug", "id"]);
      return {
        kind,
        refType: "releases",
        refId,
        title: `${kind === "song" ? "New single" : "New album"}: ${title}`,
        body: firstText(row, ["description", "summary", "credits"]),
        imageUrl: firstText(row, ["cover_image", "cover_url", "image_url"]),
        artistId: Number.isFinite(artistId as number) ? artistId : null,
        link: slug ? `/releases/${slug}` : null,
      };
    }
    case "products": {
      const title = firstText(row, ["name", "title"]) ?? "New merchandise";
      const price = row["price"];
      return {
        kind: "merch",
        refType: "products",
        refId,
        title: `New in the shop: ${title}`,
        body: firstText(row, ["description", "summary"]),
        imageUrl: firstText(row, ["image_url", "image", "cover_image"]),
        artistId: Number.isFinite(artistId as number) ? artistId : null,
        link: price !== undefined && price !== null ? `/shop/${refId}` : `/shop/${refId}`,
      };
    }
    case "tour_events": {
      const title = firstText(row, ["event_name", "name", "title"]) ?? "World tour date";
      const city = firstText(row, ["city", "location", "venue"]);
      return {
        kind: "tour",
        refType: "tour_events",
        refId,
        title: `World tour announcement: ${title}`,
        body: city ? `${city} is now on the ZONÉ world tour calendar.` : null,
        imageUrl: firstText(row, ["cover_image", "image_url"]),
        artistId: Number.isFinite(artistId as number) ? artistId : null,
        link: `/tour/${refId}`,
      };
    }
    case "artists": {
      const name = firstText(row, ["stage_name", "name"]) ?? "ZONÉ artist";
      return {
        kind: "artist",
        refType: "artists",
        refId,
        title: `${name} update`,
        body: firstText(row, ["description"]),
        imageUrl: firstText(row, ["profile_image", "cover_image"]),
        artistId: Number.isFinite(artistId as number) ? artistId : null,
        link: `/artists/${refId}`,
      };
    }
    case "announcements": {
      const title = firstText(row, ["title", "headline", "name"]) ?? "Official announcement";
      return {
        kind: "news",
        refType: "announcements",
        refId,
        title,
        body: firstText(row, ["body", "content", "summary", "excerpt"]),
        imageUrl: firstText(row, ["image_url", "cover_image"]),
        link: firstText(row, ["slug"]) ? `/announcements/${firstText(row, ["slug"])}` : `/announcements/${refId}`,
      };
    }
    case "comebacks": {
      const title = firstText(row, ["title", "name"]) ?? "Comeback";
      return {
        kind: "comeback",
        refType: "comebacks",
        refId,
        title: `Comeback announcement: ${title}`,
        body: firstText(row, ["description", "summary"]),
        imageUrl: firstText(row, ["cover_image", "image_url"]),
        artistId: Number.isFinite(artistId as number) ? artistId : null,
        link: "/news",
      };
    }
    case "events": {
      const title = firstText(row, ["title", "name"]) ?? "Fan event";
      return {
        kind: "event",
        refType: "events",
        refId,
        title: `Community event: ${title}`,
        body: firstText(row, ["description", "summary"]),
        imageUrl: firstText(row, ["image_url", "cover_image"]),
        link: "/events",
      };
    }
    default:
      return null;
  }
}
