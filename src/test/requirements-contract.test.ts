import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Regression guards for the requirements that live outside TypeScript:
 * the intro's monochrome palette, and the database contract in the
 * Supabase migration (author attribution + per-artist authorization).
 *
 * These read the real files, so a future edit that reintroduces blue/cyan,
 * a destructive migration statement or a missing artist policy fails here.
 */

const read = (relativePath: string) => readFileSync(resolve(process.cwd(), relativePath), "utf8");

const INTRO_CSS = read("src/styles/cinematic-intro.css");
const INTRO_TSX = read("src/components/site/CinematicIntro.tsx");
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

  it("uses a pure black stage", () => {
    expect(INTRO_CSS).toMatch(/\.intro-root\s*\{[^}]*background:\s*#000\b/s);
  });

  it("declares a real colour palette rather than a static image", () => {
    expect(colors.length).toBeGreaterThan(10);
    expect(INTRO_CSS).not.toMatch(/url\(\s*['"]?https?:/);
  });

  it("stays inside black / gray / silver / white — no blue or cyan tint", () => {
    const tinted = colors.filter(({ r, g, b }) => b - r > 18 || b - g > 12);
    expect(tinted).toEqual([]);
  });

  it("never names a non-monochrome colour", () => {
    expect(INTRO_CSS.toLowerCase()).not.toMatch(/\b(blue|cyan|teal|indigo|violet|magenta)\b/);
  });

  it("honours reduced-motion preferences", () => {
    expect(INTRO_CSS).toMatch(/prefers-reduced-motion/);
  });
});

describe("cinematic intro controls", () => {
  it("reveals the official wordmark", () => {
    expect(INTRO_TSX).toContain("ZONÉ BOY");
  });

  it("provides Skip Intro and Replay Intro controls", () => {
    expect(INTRO_TSX).toContain('data-testid="intro-skip"');
    expect(INTRO_TSX).toContain('data-testid="intro-replay"');
  });

  it("is a modal that does not block the homepage underneath", () => {
    expect(INTRO_TSX).toMatch(/aria-modal/);
    expect(INTRO_TSX).toMatch(/intro-session/);
  });

  it("never adds a second h1, so each page keeps one real heading", () => {
    // The overlay used to render <h1 class="intro-wordmark">ZONÉ BOY</h1>, which
    // gave every page two h1 elements and made `h1` an ambiguous locator.
    expect(INTRO_TSX).not.toMatch(/<h1[\s>]/);
    expect(INTRO_TSX).toMatch(/className="intro-wordmark"/);
    expect(INTRO_TSX).toMatch(/className="intro-wordmark"[^>]*aria-hidden/);
  });
});

describe("migration contract", () => {
  it("is additive: no destructive statements on user data", () => {
    expect(MIGRATION).not.toMatch(/drop\s+table/i);
    expect(MIGRATION).not.toMatch(/\btruncate\b/i);
    expect(MIGRATION).not.toMatch(/\bdelete\s+from\b/i);
    expect(MIGRATION).toMatch(/add column if not exists/i);
  });

  it("stores the real publisher instead of guessing it", () => {
    expect(MIGRATION).toMatch(/author_id/);
    expect(MIGRATION).toMatch(/author_kind/);
    expect(MIGRATION).toMatch(/author_name/);
    // The backfill must never overwrite an attribution that already exists.
    expect(MIGRATION).toMatch(/where author_kind is null/i);
  });

  it("only administrators may publish or edit official announcements", () => {
    expect(MIGRATION).toMatch(/create policy announcements_admin_insert/i);
    expect(MIGRATION).toMatch(/create policy announcements_admin_update/i);
    // public.is_admin() is defined with no arguments in the base schema; calling
    // is_admin(auth.uid()) would abort the migration with "function does not exist".
    expect(MIGRATION).toMatch(/public\.is_admin\(\)/);
    expect(MIGRATION).not.toMatch(/public\.is_admin\(auth\.uid\(\)\)/);
    expect(MIGRATION).toMatch(/author_id is null or author_id = auth\.uid\(\)/i);
  });

  it("scopes artist writes to the artist account that owns them", () => {
    expect(MIGRATION).toMatch(/create policy posts_artist_insert/i);
    expect(MIGRATION).toMatch(/create policy posts_artist_update/i);
    expect(MIGRATION).toMatch(/create policy posts_artist_delete/i);
    const scoped = MIGRATION.match(/public\.is_artist_account\(artist_id\)/g) ?? [];
    expect(scoped.length).toBeGreaterThanOrEqual(3);
    expect(MIGRATION).toMatch(/user_id = auth\.uid\(\)/);
  });

  it("lets an artist read back their own drafts and posting history", () => {
    // posts_read only exposes published rows, so drafts need their own policy.
    expect(MIGRATION).toMatch(/create policy posts_artist_read_own/i);
    expect(MIGRATION).toMatch(/for select to authenticated[\s\S]*?user_id = auth\.uid\(\)/i);
  });

  it("links each login to exactly one artist row", () => {
    expect(MIGRATION).toMatch(/create table if not exists public\.artist_accounts/i);
    expect(MIGRATION).toMatch(/user_id uuid primary key references auth\.users/i);
    expect(MIGRATION).toMatch(/unique\s*\(\s*artist_id\s*\)/i);
    expect(MIGRATION).toMatch(/create policy artist_accounts_read_own/i);
  });

  it("keeps likes and comments to the acting user", () => {
    expect(MIGRATION).toMatch(/create policy likes_own_write/i);
    expect(MIGRATION).toMatch(/create policy comments_own_write/i);
    // Enabling RLS on likes/comments must not hide other people's threads and
    // like counts from visitors who are not signed in.
    expect(MIGRATION).toMatch(/alter table public\.likes enable row level security/i);
    expect(MIGRATION).toMatch(/alter table public\.comments enable row level security/i);
    expect(MIGRATION).toMatch(/create policy likes_public_read[\s\S]*?for select to anon, authenticated/i);
    expect(MIGRATION).toMatch(/create policy comments_public_read[\s\S]*?for select to anon, authenticated/i);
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
    expect(LINKING).not.toMatch(/\bdelete\s+from\b/i);
    expect(LINKING).not.toMatch(/drop\s+table/i);
  });

  it("covers all four official members", () => {
    for (const member of ["SEOHA", "JUN", "RYU", "RAON"]) {
      expect(LINKING).toContain(`'${member}'`);
    }
  });
});

/**
 * The brief requires each artist's posts to appear on their own profile page.
 * `artistUpdatesForQuery` existed but was never used, so the profile page showed
 * nothing; these guards keep the wiring in place.
 */
describe("artist profile page updates", () => {
  const PROFILE = read("src/routes/artists.$id.tsx");

  it("queries that artist's own updates on their profile page", () => {
    expect(PROFILE).toMatch(/artistUpdatesForQuery\(artistId\)/);
    expect(PROFILE).toMatch(/id="artist-updates"/);
  });

  it("renders the shared update card so profile and homepage stay consistent", () => {
    expect(PROFILE).toMatch(/<UpdateCard/);
    expect(PROFILE).toMatch(/from "@\/components\/artist-updates\/ArtistUpdatesSection"/);
  });
});
