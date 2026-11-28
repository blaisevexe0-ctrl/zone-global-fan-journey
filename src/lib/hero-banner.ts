/* eslint-disable @typescript-eslint/no-explicit-any */
import { queryOptions, useQuery } from "@tanstack/react-query";
import { sb } from "./db";

/**
 * Homepage hero banner.
 *
 * The dashboard (Website content → Homepage hero) stores the banner under the
 * `admin.content.hero` site-settings document, including the storage reference
 * returned by an upload. The public homepage used to read the older
 * `home.heroImage` key instead, so an uploaded banner never appeared.
 *
 * Both documents are read here and merged with the admin values winning, which
 * keeps any legacy banner visible and makes the admin editor the source of
 * truth. Nothing is written here: values are only normalised for display.
 */
export const HERO_ADMIN_KEY = "admin.content.hero";
export const HERO_HOME_KEY = "home";

/** Zero-width and word-joiner characters that get pasted into URLs. */
const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF]/g;

export type HeroBanner = {
  /** Banner currently published by the admin editor. */
  image: string;
  /** Previous banner, used when the newest image fails to load. */
  fallbackImage: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
};

export const HERO_BANNER_DEFAULTS: HeroBanner = {
  image: "",
  fallbackImage: "",
  title: "",
  subtitle: "",
  ctaLabel: "",
};

export function cleanHeroText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(INVISIBLE, "").replace(/\s+/g, " ").trim();
}

/**
 * Accepts a storage signed URL, an absolute http(s) URL or a site-relative
 * path. Anything else (javascript:, data:, garbage) is rejected so a broken or
 * unsafe reference can never replace a working banner.
 */
export function normalizeBannerUrl(value: unknown): string {
  const raw = cleanHeroText(value);
  if (!raw) return "";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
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

/** Merges the admin hero document with the legacy `home` document. */
export function mergeHeroBanner(admin?: any, home?: any): HeroBanner {
  const adminDoc = admin && typeof admin === "object" ? admin : {};
  const homeDoc = home && typeof home === "object" ? home : {};

  const adminImage = normalizeBannerUrl(adminDoc.image);
  const legacyImage = normalizeBannerUrl(homeDoc.heroImage);
  const image = adminImage || legacyImage;
  // Keep the banner that was live before this upload as the fallback, so a
  // broken new reference still shows a working image instead of nothing.
  const fallbackImage = adminImage && legacyImage && adminImage !== legacyImage ? legacyImage : "";

  return {
    image,
    fallbackImage,
    title: cleanHeroText(adminDoc.title) || cleanHeroText(homeDoc.heroTitle),
    subtitle: cleanHeroText(adminDoc.subtitle) || cleanHeroText(homeDoc.heroSubtitle),
    ctaLabel: cleanHeroText(adminDoc.ctaLabel) || cleanHeroText(homeDoc.heroCta),
  };
}

/** One round trip for both settings documents; a blocked read keeps the defaults. */
export async function loadHeroBanner(): Promise<HeroBanner> {
  const { data, error } = await sb
    .from("site_settings")
    .select("key,payload")
    .in("key", [HERO_ADMIN_KEY, HERO_HOME_KEY]);
  if (error) return HERO_BANNER_DEFAULTS;

  const rows = (data ?? []) as { key: string; payload: any }[];
  const adminDoc = rows.find((row) => row.key === HERO_ADMIN_KEY)?.payload;
  const homeDoc = rows.find((row) => row.key === HERO_HOME_KEY)?.payload;
  return mergeHeroBanner(adminDoc, homeDoc);
}

export const heroBannerQuery = queryOptions({
  queryKey: ["site", "hero-banner"],
  queryFn: () => loadHeroBanner().catch(() => HERO_BANNER_DEFAULTS),
  staleTime: 30_000,
});

export function useHeroBanner(): HeroBanner {
  const query = useQuery(heroBannerQuery);
  return query.data ?? HERO_BANNER_DEFAULTS;
}
