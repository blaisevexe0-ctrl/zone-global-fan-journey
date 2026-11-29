import { describe, expect, it } from "vitest";
import { ANON_FAN_LABEL, AGENCY_NAME, agencyAuthorColumns, isOfficialAuthor, resolveAuthor } from "@/lib/attribution";

/**
 * Regression suite for the reported bug: an announcement published with the
 * CM ENTERTAINMENT admin account was displayed as "ZONÉ FAN".
 *
 * Reproduced from the live database: the announcement post row had
 * user_id = null, artist_id = null and source_kind = null, which the old
 * PostCard turned into `post.source_kind ? ... : 'ZONÉ Fan'`.
 */
describe("announcement author attribution", () => {
  it("never labels an ownerless agency announcement as ZONÉ Fan (reproduced row)", () => {
    const reproducedRow = { user_id: null, artist_id: null, source_kind: null, author_id: null, author_name: null, author_kind: null };
    const author = resolveAuthor(reproducedRow);
    expect(author.name).toBe(AGENCY_NAME);
    expect(author.name).not.toBe(ANON_FAN_LABEL);
    expect(author.kind).toBe("agency");
    expect(isOfficialAuthor(author)).toBe(true);
  });

  it("shows CM ENTERTAINMENT for a stored agency author, keeping the real publisher id", () => {
    const adminId = "8f1b7a2e-0000-4000-8000-000000000001";
    const author = resolveAuthor({ user_id: adminId, ...agencyAuthorColumns(adminId) });
    expect(author.name).toBe(AGENCY_NAME);
    expect(author.id).toBe(adminId);
    expect(author.verified).toBe(true);
  });

  it("keeps attribution on an admin-authored row that has no source_kind", () => {
    const adminId = "8f1b7a2e-0000-4000-8000-000000000001";
    const author = resolveAuthor({ user_id: adminId, source_kind: null, author_kind: "agency", author_name: "CM ENTERTAINMENT" });
    expect(author.name).toBe(AGENCY_NAME);
    expect(author.kind).toBe("agency");
  });

  it("attributes an artist post to the artist, not to a fan", () => {
    const author = resolveAuthor({ user_id: "artist-user", artist_id: 2, source_kind: null }, { artistName: "SEOHA", artistImage: "seoha.jpg" });
    expect(author.name).toBe("SEOHA");
    expect(author.kind).toBe("artist");
    expect(author.verified).toBe(true);
    expect(author.avatarUrl).toBe("seoha.jpg");
  });

  it("still labels a genuine fan post with that fan's own name", () => {
    const author = resolveAuthor(
      { user_id: "fan-user", artist_id: null, source_kind: null },
      { profile: { full_name: "Mina", username: "mina" } },
    );
    expect(author.kind).toBe("fan");
    expect(author.name).toBe("Mina");
    expect(author.verified).toBe(false);
  });

  it("falls back to the anonymous label only for ownerless, non-official rows", () => {
    const author = resolveAuthor({ user_id: "fan-user", artist_id: null, source_kind: null });
    expect(author.name).toBe(ANON_FAN_LABEL);
    expect(author.verified).toBe(false);
  });

  it("does not invent ZONÉ Fan for any official content shape", () => {
    const officialRows = [
      { user_id: null, artist_id: null, source_kind: null },
      { user_id: null, artist_id: null, source_kind: "releases" },
      { user_id: "admin", artist_id: null, source_kind: "announcement" },
      { user_id: "admin", artist_id: null, source_kind: null, author_kind: "agency", author_name: null },
    ];
    for (const row of officialRows) {
      const author = resolveAuthor(row);
      expect(author.name).not.toBe(ANON_FAN_LABEL);
      expect(isOfficialAuthor(author)).toBe(true);
    }
  });
});
