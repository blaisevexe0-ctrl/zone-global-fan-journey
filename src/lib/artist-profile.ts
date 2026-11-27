/* eslint-disable @typescript-eslint/no-explicit-any */
import { queryOptions } from "@tanstack/react-query";
import { getSetting, saveSetting } from "./admin";
import { sb } from "./db";

/**
 * Extended artist profile data.
 *
 * The generated `artists` table already stores the core columns (name, stage_name,
 * position, debut_date, description, profile_image, cover_image, gallery, socials,
 * sort_order, Status). The extra attributes requested by the artist management
 * screen (artist type, agency, nationality, active/archived flags and the roster of
 * group members) live in the existing `site_settings` document store, so no
 * destructive schema change or table recreation is required. RLS still protects
 * every write: only administrators may update `site_settings`.
 */
export type ArtistMember = {
  id: string;
  name: string;
  profile_image: string;
  position: string;
  bio: string;
};

export type ArtistProfile = {
  artist_type: string;
  agency: string;
  nationality: string;
  active: boolean;
  arch_ived: boolean;
  members: ArtistMember[];
};

export type ArtistDirectory = Record<string, ArtistProfile>;

export const ARTIST_DIRECTORY_KEY = "artist.directory";

export const ARTIST_TYPES = ["Solo", "Group"];

export const DEFAULT_ARTIST_PROFILE: ArtistProfile = {
  artist_type: "Solo",
  agency: "CM Entertainment",
  nationality: "",
  active: true,
  arch_ived: false,
  members: [],
};

/** Reads the whole directory in one round trip. */
export async function loadArtistDirectory(): Promise<ArtistDirectory> {
  const payload = await getSetting<ArtistDirectory>(ARTIST_DIRECTORY_KEY, {});
  return payload ?? {};
}

/** Merges one artist's extended profile into the shared directory document. */
export async function saveArtistProfile(id: string | number, profile: ArtistProfile): Promise<void> {
  const current = await getSetting<ArtistDirectory>(ARTIST_DIRECTORY_KEY, {});
  const next: ArtistDirectory = { ...(current ?? {}), [String(id)]: profile };
  await saveSetting(ARTIST_DIRECTORY_KEY, next);
}

export async function removeArtistProfile(id: string | number): Promise<void> {
  const current = await getSetting<ArtistDirectory>(ARTIST_DIRECTORY_KEY, {});
  const next: ArtistDirectory = { ...(current ?? {}) };
  delete next[String(id)];
  await saveSetting(ARTIST_DIRECTORY_KEY, next);
}

/** Normalises a stored entry, so callers never deal with missing keys. */
export function profileOf(directory: ArtistDirectory | undefined, id: unknown): ArtistProfile {
  const found = (directory ?? {})[String(id ?? "")];
  if (!found) return { ...DEFAULT_ARTIST_PROFILE, members: [] };
  return {
    ...DEFAULT_ARTIST_PROFILE,
    ...found,
    members: Array.isArray(found.members) ? found.members : [],
  };
}

export function makeMemberId(): string {
  const raw = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().replace(/-/g, "")
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `m-${raw.slice(0, 10)}`;
}

/** "Instagram | https://instagram.com/zone" lines -> { Instagram: "https://…" }. */
export function parseSocials(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of String(raw ?? "").split("\n")) {
    const [label, url] = line.split("|").map((part) => part.trim());
    if (label && url) out[label] = url;
  }
  return out;
}

export function socialsToLines(socials: unknown): string {
  if (!socials || typeof socials !== "object") return "";
  return Object.entries(socials as Record<string, string>)
    .filter(([, url]) => url)
    .map(([label, url]) => `${label} | ${url}`)
    .join("\n");
}

export function slugify(value: string): string {
  const base = String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  return base || "artist";
}

/** Next sort order so newly created artists land after the existing roster. */
export function nextSortOrder(rows: any[]): number {
  const values = (rows ?? []).map((row) => Number(row?.sort_order ?? 0)).filter((value) => Number.isFinite(value));
  return values.length ? Math.max(...values) + 1 : 1;
}

/** Public catalogue view: fails soft, because an anonymous visitor must still see the site. */
export const artistDirectoryQuery = queryOptions({
  queryKey: ["artist-directory"],
  queryFn: () => loadArtistDirectory().catch(() => ({} as ArtistDirectory)),
});

/** Resolves the Supabase client for callers that need the table directly. */
export { sb };
