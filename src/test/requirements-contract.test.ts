import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Regression guards for the two requirements that live outside TypeScript:
 * the intro palette (visual identity) and the database contract in the
 * Supabase migration (author attribution + per-artist authorization).
 */

const read = (relativePath: string) =>
  readFileSync(fileURLToPath(new URL(`../../${relativePath}`, import.meta.url)), "utf8");

const INTRO_CSS = read("src/styles/cinematic-intro.css");
const MIGRATION = read("supabase/migrations/20261129120000_artist_accounts_author_attribution.sql");
const LINKING = read("supabase/artist-account-linking.sql");

type Rgb = { r: number; g: number; b: number };

function hexColors(css: string): Rgb[] {
  const found: Rgb[] = [];
  for (const match of css.matchAll(/#([0-9a-f]{3}|[0-9a-f]{6})\b/gi)) {
    let hex = match[1];
    if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
    found.push({
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
    });
  }
  return found;
}

function rgbColors(css: string): Rgb[] {
  const found: Rgb[] = [];
  for (const match of css.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/gi)) {
    found.push({ r: Number(match[1]), g: Number(match[2]), b: Number(match[3]) });
  }
  return found;
}

describe("cinematic intro palette", () => {
  const colors = [...hexColors(INTRO_CSS), ...rgbColors(INTRO_CSS)];

  it("uses a black base for the full-screen stage", () => {
    expect(INTRO_CSS).toMatch(/\.intro-root\s*\{[^}]*background:\s*#000\b/s);
  });

  it("declares an actual colour palette", () => {
    expect(colors.length).toBeGreaterThan(10);
  });

  it("contains no blue or cyan tint (black / gray / silver / white only)", () => {
    const tinted = colors.filter(({ r, g, b }) => b - r > 18 || b - g > 12);
    expect(tinted).toEqual([]);
  });

  it("does not name blue or cyan anywhere", () => {
    expect(INTRO_CSS.toLowerCase()).not.toMatch(/\b(blue|cyan|teal|indigo|violet)\b/);
  });

  it("renders the ZONÉ BOY wordmark and an accessible skip control", () => {
    expect(INTRO_CSS).toMatch(/\.intro-wordmark/);
    expect(INTRO_CSS).toMatch(/\.intro-skip/);
    expect(INTRO_CSS).toMatch(/prefers-reduced-motion/);
  });
});

describe("migration contract", () => {
  it("is additive: no destructive statements", () => {
    expect(MIGRATION).not.toMatch(/drop\s+table/i);
    expect(MIGRATION).not.toMatch(/truncate/i);
    expect(MIGRATION).not.toMatch(/delete\s+from/i);
    expect(MIGRATION).toMatch(/add column if not exists/i);
  });

  it("stores the real publisher instead of guessing it", () => {
    expect(MIGRATION).toMatch(/author_id/);
    expect(MIGRATION).toMatch(/author_kind/);
    expect(MIGRATION).toMatch(/author_name/);
    // Backfill must never overwrite an attribution that already exists.
    expect(MIGRATION).toMatch(/where author_kind is null/i);
  });

  it("only administrators may publish official announcements", () => {
    expect(MIGRATION).toMatch(/create policy announcements_admin_insert/i);
    expect(MIGRATION).toMatch(/public\.is_admin\(auth\.uid\(\)\)/);
    expect(MIGRATION).toMatch(/author_id is null or author_id = auth\.uid\(\)/i);
  });

  it("scopes artist writes to the artist they own", () => {
    expect(MIGRATION).toMatch(/create policy posts_artist_insert/i);
    expect(MIGRATION).toMatch(/create policy posts_artist_update/i);
    expect(MIGRATION).toMatch(/create policy posts_artist_delete/i);
    const scoped = MIGRATION.match(/public\.is_artist_account\(artist_id\)/g) ?? [];
    expect(scoped.length).toBeGreaterThanOrEqual(3);
    expect(MIGRATION).toMatch(/user_id = auth\.uid\(\)/);
  });

  it("defines the artist account link table with a unique artist per login", () => {
    expect(MIGRATION).toMatch(/create table if not exists public\.artist_accounts/i);
    expect(MIGRATION).toMatch(/user_id uuid primary key references auth\.users/i);
    expect(MIGRATION).toMatch(/unique \(artist_id\)/i);
  });

  it("restricts media uploads to the uploader's own storage folder", () => {
    expect(MIGRATION).toMatch(/create policy media_artist_upload/i);
    expect(MIGRATION).toMatch(/artist-updates/);
    expect(MIGRATION).toMatch(/auth\.uid\(\)::text/);
  });
});

describe("artist account linking script", () => {
  it("links by e-mail without deleting or overwriting anything", () => {
    expect(LINKING).toMatch(/insert into public\.artist_accounts/i);
    expect(LINKING).toMatch(/on conflict do nothing/i);
    expect(LINKING).not.toMatch(/delete\s+from/i);
    expect(LINKING).not.toMatch(/drop\s+table/i);
  });

  it("covers all four official members", () => {
    for (const member of ["SEOHA", "JUN", "RYU", "RAON"]) {
      expect(LINKING).toContain(`'${member}'`);
    }
  });
});
