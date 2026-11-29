import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  PROMOTION_KINDS,
  PROMOTION_STATUSES,
  allPromotionsQuery,
  isPromotionLive,
  livePromotionsQuery,
  promotionsRetry,
  promotionsTableMissing,
  sortPromotions,
  toPromotionPayload,
  validatePromotion,
  type PromotionDraft,
} from "@/lib/promotions";

const base: PromotionDraft = { title: "World Tour 2026", status: "published", kind: "tour", priority: 0 };

const read = (path: string) => readFileSync(`${process.cwd()}/${path}`, "utf8");

/**
 * Regression cover for the /promotions infinite-loading bug: the table had not been
 * migrated, PostgREST answered 404, and React Query retried that hopeless request with
 * exponential backoff, so visitors sat on "Loading promotions…" for ~10s instead of
 * seeing the empty state.
 */
describe("promotions loading behaviour", () => {
  const missingTable = {
    code: "PGRST205",
    message: "Could not find the table 'public.promotions' in the schema cache",
  };

  it("recognises a missing promotions table", () => {
    expect(promotionsTableMissing(missingTable)).toBe(true);
    expect(promotionsTableMissing({ code: "42P01" })).toBe(true);
    expect(promotionsTableMissing({ message: "relation \"promotions\" does not exist" })).toBe(true);
  });

  it("does not retry a table that has not been migrated yet", () => {
    expect(promotionsRetry(0, missingTable)).toBe(false);
    expect(promotionsRetry(1, missingTable)).toBe(false);
    expect(promotionsRetry(5, missingTable)).toBe(false);
  });

  it("retries a transient failure once and then settles", () => {
    expect(promotionsRetry(0, new Error("Failed to fetch"))).toBe(true);
    expect(promotionsRetry(1, new Error("Failed to fetch"))).toBe(false);
  });

  it("applies the retry policy to both promotions queries", () => {
    expect(livePromotionsQuery.retry).toBe(promotionsRetry);
    expect(allPromotionsQuery.retry).toBe(promotionsRetry);
  });

  it("renders an empty state, not a permanent loader, when the table is missing", () => {
    const page = read("src/routes/promotions.tsx");
    expect(page).toContain("promotionsTableMissing(error)");
    expect(page).toContain('title="No promotions running right now"');
    expect(page).toContain('title="Promotions could not be loaded"');
  });
});

describe("promotion validation", () => {
  it("accepts a complete promotion", () => {
    expect(validatePromotion({ ...base, link_url: "/world-tour", cta_label: "Get tickets" })).toEqual([]);
  });

  it("requires a title", () => {
    expect(validatePromotion({ ...base, title: "   " })).toContain("A promotion needs a title.");
  });

  it("rejects an unknown status", () => {
    const errors = validatePromotion({ ...base, status: "live" as PromotionDraft["status"] });
    expect(errors.join(" ")).toMatch(/valid status/i);
  });

  it("rejects a link that is neither absolute nor an in-site path", () => {
    const errors = validatePromotion({ ...base, link_url: "world-tour", cta_label: "Go" });
    expect(errors.join(" ")).toMatch(/must start with https:\/\/ or \//);
  });

  it("requires a button label when a link is present", () => {
    const errors = validatePromotion({ ...base, link_url: "/shop" });
    expect(errors.join(" ")).toMatch(/button label/i);
  });

  it("rejects an end date before the start date", () => {
    const errors = validatePromotion({ ...base, starts_at: "2026-12-10T10:00", ends_at: "2026-12-01T10:00" });
    expect(errors.join(" ")).toMatch(/end date cannot be before/i);
  });

  it("rejects a negative display order", () => {
    expect(validatePromotion({ ...base, priority: -3 }).join(" ")).toMatch(/zero or a positive number/i);
  });

  it("offers only the three statuses the database accepts", () => {
    expect([...PROMOTION_STATUSES]).toEqual(["draft", "published", "archived"]);
    expect(PROMOTION_KINDS).toContain("tour");
  });
});

describe("promotion visibility", () => {
  const now = new Date("2026-11-29T12:00:00Z");

  it("hides drafts and archived promotions", () => {
    expect(isPromotionLive({ status: "draft", starts_at: null, ends_at: null }, now)).toBe(false);
    expect(isPromotionLive({ status: "archived", starts_at: null, ends_at: null }, now)).toBe(false);
  });

  it("shows a published promotion with no window", () => {
    expect(isPromotionLive({ status: "published", starts_at: null, ends_at: null }, now)).toBe(true);
  });

  it("hides a promotion before it starts", () => {
    expect(isPromotionLive({ status: "published", starts_at: "2026-12-01T00:00:00Z", ends_at: null }, now)).toBe(false);
  });

  it("hides a promotion after it ends", () => {
    expect(isPromotionLive({ status: "published", starts_at: null, ends_at: "2026-11-01T00:00:00Z" }, now)).toBe(false);
  });

  it("shows a promotion inside its window", () => {
    expect(isPromotionLive({ status: "published", starts_at: "2026-11-01T00:00:00Z", ends_at: "2026-12-31T00:00:00Z" }, now)).toBe(true);
  });
});

describe("promotion payload", () => {
  it("stores blank optional fields as null instead of empty strings", () => {
    const payload = toPromotionPayload({ ...base, subtitle: "  ", description: "" });
    expect(payload.subtitle).toBeNull();
    expect(payload.description).toBeNull();
    expect(payload.title).toBe("World Tour 2026");
  });

  it("clamps the display order and never stores NaN", () => {
    expect(toPromotionPayload({ ...base, priority: "-4" }).priority).toBe(0);
    expect(toPromotionPayload({ ...base, priority: "abc" }).priority).toBe(0);
    expect(toPromotionPayload({ ...base, priority: "7.9" }).priority).toBe(7);
  });

  it("records the creator only when creating", () => {
    expect(toPromotionPayload(base, "user-1").created_by).toBe("user-1");
    expect("created_by" in toPromotionPayload(base)).toBe(false);
  });

  it("orders live promotions by display order, then newest first", () => {
    const rows = [
      { priority: 0, created_at: "2026-11-02T00:00:00Z", id: "b" },
      { priority: 5, created_at: "2026-11-01T00:00:00Z", id: "a" },
      { priority: 0, created_at: "2026-11-03T00:00:00Z", id: "c" },
    ];
    expect(sortPromotions(rows).map((row) => row.id)).toEqual(["a", "c", "b"]);
  });

  it("recognises a missing promotions table", () => {
    expect(promotionsTableMissing({ code: "PGRST205" })).toBe(true);
    expect(promotionsTableMissing({ code: "42P01" })).toBe(true);
    expect(promotionsTableMissing({ code: "42501" })).toBe(false);
    expect(promotionsTableMissing(null)).toBe(false);
  });
});

describe("promotions management contract", () => {
  it("ships a migration that enables RLS and restricts writes to administrators", () => {
    const sql = read("supabase/migrations/20261129130000_promotions_system.sql");
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS public\.promotions/);
    expect(sql).toMatch(/ENABLE ROW LEVEL SECURITY/);
    expect(sql).toMatch(/promotions_public_read/);
    expect(sql).toMatch(/status = 'published'/);
    expect(sql).toMatch(/promotions_admin_write[\s\S]*public\.is_admin\(\)/);
    // Additive only: the migration must never remove data.
    expect(sql).not.toMatch(/DROP TABLE/i);
    expect(sql).not.toMatch(/DELETE FROM/i);
    expect(sql).not.toMatch(/TRUNCATE/i);
  });

  it("exposes a public promotions page fed by the database", () => {
    const page = read("src/routes/promotions.tsx");
    expect(page).toMatch(/livePromotionsQuery/);
    expect(page).toMatch(/promotion-list/);
  });

  it("keeps the admin dashboard connected instead of the old placeholder", () => {
    const admin = read("src/routes/admin.tsx");
    expect(admin).not.toMatch(/still being built/);
    expect(admin).toMatch(/agencyAuthorColumns\(userId, AGENCY_NAME\)/);
    expect(admin).toMatch(/from\("artist_accounts"\)/);
    expect(admin).toMatch(/savePromotion/);
  });

  it("never ships a service-role key or hardcoded fan attribution in the admin code", () => {
    const admin = read("src/routes/admin.tsx");
    expect(admin).not.toMatch(/service_role/);
    expect(admin).not.toMatch(/eyJhbGciOi/);
    expect(admin).not.toMatch(/ZONÉ Fan/);
  });
});
