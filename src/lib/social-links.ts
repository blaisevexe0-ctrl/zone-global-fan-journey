/* eslint-disable @typescript-eslint/no-explicit-any */
import { queryOptions, useQuery } from "@tanstack/react-query";
import { sb } from "./db";

/**
 * Official social links.
 *
 * The dashboard (Website content → Social links) stores an ordered list of
 * `{ platform, url, handle, status }` rows in the `admin.content.socials`
 * site-settings document. The public site used to read the older
 * `home.socials` map instead, so links added by the admin never appeared.
 *
 * Both stores are read here and merged, which keeps any legacy entry visible
 * while making the admin list the source of truth. Nothing is written: the
 * stored data is only normalised for display.
 */
export const SOCIAL_LINKS_KEY = "admin.content.socials";
export const HOME_SETTINGS_KEY = "home";

export type SocialLink = {
  platform: string;
  url: string;
  handle: string;
};

export type SocialLinkRow = {
  platform?: unknown;
  url?: unknown;
  handle?: unknown;
  status?: unknown;
};

/** Zero-width and word-joiner characters that get pasted into profile URLs. */
const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF]/g;

export function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(INVISIBLE, "").replace(/\s+/g, " ").trim();
}

/** Adds a missing scheme and rejects anything that is not a real web URL. */
export function normalizeSocialUrl(value: unknown): string {
  const raw = cleanText(value);
  if (!raw) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    if (!parsed.hostname.includes(".")) return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

function platformFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const label = host.split(".")[0] ?? "";
    return label ? label.charAt(0).toUpperCase() + label.slice(1) : "Official";
  } catch {
    return "Official";
  }
}

function dedupeKey(url: string): string {
  return url.replace(/\/+$/, "").toLowerCase();
}

/**
 * Merges the admin list with the legacy `home.socials` map.
 * Rows marked Hidden are skipped, as are rows without a usable URL.
 */
export function mergeSocialLinks(items: unknown, legacy?: unknown): SocialLink[] {
  const links: SocialLink[] = [];
  const seen = new Set<string>();

  const push = (platform: unknown, url: unknown, handle: unknown) => {
    const cleanUrl = normalizeSocialUrl(url);
    if (!cleanUrl) return;
    const key = dedupeKey(cleanUrl);
    if (seen.has(key)) return;
    seen.add(key);
    links.push({
      platform: cleanText(platform) || platformFromUrl(cleanUrl),
      url: cleanUrl,
      handle: cleanText(handle),
    });
  };

  for (const row of Array.isArray(items) ? (items as SocialLinkRow[]) : []) {
    if (!row || typeof row !== "object") continue;
    if (cleanText(row.status).toLowerCase() === "hidden") continue;
    push(row.platform, row.url, row.handle);
  }

  if (legacy && typeof legacy === "object" && !Array.isArray(legacy)) {
    for (const [platform, url] of Object.entries(legacy as Record<string, unknown>)) {
      push(platform, url, "");
    }
  }

  return links;
}

/** One round trip for both settings documents; anonymous visitors fail soft. */
export async function loadSocialLinks(): Promise<SocialLink[]> {
  const { data, error } = await sb
    .from("site_settings")
    .select("key,payload")
    .in("key", [SOCIAL_LINKS_KEY, HOME_SETTINGS_KEY]);
  if (error) throw error;

  const rows = (data ?? []) as { key: string; payload: any }[];
  const adminItems = rows.find((row) => row.key === SOCIAL_LINKS_KEY)?.payload?.items;
  const legacyMap = rows.find((row) => row.key === HOME_SETTINGS_KEY)?.payload?.socials;
  return mergeSocialLinks(adminItems, legacyMap);
}

export const socialLinksQuery = queryOptions({
  queryKey: ["site", "social-links"],
  queryFn: () => loadSocialLinks().catch(() => [] as SocialLink[]),
  staleTime: 30_000,
});

export function useSocialLinks() {
  const query = useQuery(socialLinksQuery);
  return { links: query.data ?? [], loading: query.isLoading };
}
