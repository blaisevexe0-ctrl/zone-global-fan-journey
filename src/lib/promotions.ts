import { queryOptions } from "@tanstack/react-query";
import { sb } from "./db";
import { q } from "./queries";

/**
 * Promotions Management System data layer.
 *
 * A promotion is a time-boxed campaign banner (release push, tour sale, merch drop,
 * membership drive). Visitors only ever see `published` rows inside their date window —
 * the same rule the database enforces in promotions_public_read, so a page that renders
 * this list can never show a draft even if a policy were misconfigured.
 */

export const PROMOTION_STATUSES = ["draft", "published", "archived"] as const;
export type PromotionStatus = (typeof PROMOTION_STATUSES)[number];

export const PROMOTION_KINDS = ["campaign", "release", "tour", "merch", "membership"] as const;
export type PromotionKind = (typeof PROMOTION_KINDS)[number];

export type Promotion = {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  kind: string;
  badge: string | null;
  image_url: string | null;
  link_url: string | null;
  cta_label: string | null;
  status: PromotionStatus;
  priority: number;
  starts_at: string | null;
  ends_at: string | null;
  created_at?: string | null;
};

export type PromotionDraft = {
  title: string;
  subtitle?: string | null;
  description?: string | null;
  kind?: string;
  badge?: string | null;
  image_url?: string | null;
  link_url?: string | null;
  cta_label?: string | null;
  status: PromotionStatus;
  priority?: number | string | null;
  starts_at?: string | null;
  ends_at?: string | null;
};

const text = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
};

/** Blank strings from a form are stored as NULL rather than as empty text. */
export function toPromotionPayload(draft: PromotionDraft, createdBy?: string | null) {
  const priorityRaw = draft.priority === null || draft.priority === undefined || draft.priority === "" ? 0 : Number(draft.priority);
  return {
    title: (draft.title ?? "").trim(),
    subtitle: text(draft.subtitle),
    description: text(draft.description),
    kind: text(draft.kind) ?? "campaign",
    badge: text(draft.badge),
    image_url: text(draft.image_url),
    link_url: text(draft.link_url),
    cta_label: text(draft.cta_label),
    status: draft.status,
    priority: Number.isFinite(priorityRaw) ? Math.max(0, Math.trunc(priorityRaw)) : 0,
    starts_at: text(draft.starts_at),
    ends_at: text(draft.ends_at),
    ...(createdBy ? { created_by: createdBy } : {}),
  };
}

/**
 * Validation shared by the admin form and the tests, so the rules that gate a save
 * live in exactly one place.
 */
export function validatePromotion(draft: PromotionDraft): string[] {
  const errors: string[] = [];
  const title = (draft.title ?? "").trim();

  if (!title) errors.push("A promotion needs a title.");
  if (title.length > 120) errors.push("Keep the title under 120 characters.");
  if (!PROMOTION_STATUSES.includes(draft.status)) errors.push("Choose a valid status (draft, published or archived).");

  const link = text(draft.link_url);
  if (link && !/^(https?:\/\/|\/)/i.test(link)) {
    errors.push("The link must start with https:// or / (an in-site path).");
  }
  if (link && !text(draft.cta_label)) {
    errors.push("Add a button label so visitors know what the link does.");
  }

  const priority = draft.priority;
  if (priority !== null && priority !== undefined && priority !== "") {
    const n = Number(priority);
    if (!Number.isFinite(n) || n < 0) errors.push("Display order must be zero or a positive number.");
  }

  const starts = text(draft.starts_at);
  const ends = text(draft.ends_at);
  if (starts && ends && new Date(ends).getTime() < new Date(starts).getTime()) {
    errors.push("The end date cannot be before the start date.");
  }
  if ((starts && Number.isNaN(new Date(starts).getTime())) || (ends && Number.isNaN(new Date(ends).getTime()))) {
    errors.push("One of the dates is not a valid date and time.");
  }

  return errors;
}

/** True when visitors should see this promotion at `now`. */
export function isPromotionLive(
  promotion: Pick<Promotion, "status" | "starts_at" | "ends_at">,
  now: Date = new Date(),
): boolean {
  if (promotion.status !== "published") return false;
  const t = now.getTime();
  if (promotion.starts_at) {
    const start = new Date(promotion.starts_at).getTime();
    if (!Number.isNaN(start) && start > t) return false;
  }
  if (promotion.ends_at) {
    const end = new Date(promotion.ends_at).getTime();
    if (!Number.isNaN(end) && end < t) return false;
  }
  return true;
}

/** Sorts live promotions the way the homepage renders them: featured first, then newest. */
export function sortPromotions<T extends Pick<Promotion, "priority" | "created_at">>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const byPriority = (b.priority ?? 0) - (a.priority ?? 0);
    if (byPriority !== 0) return byPriority;
    return new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime();
  });
}

/**
 * The promotions table only exists after the migration is applied. Until then the UI
 * shows a setup notice instead of an empty section that looks broken.
 */
export function promotionsTableMissing(error: unknown): boolean {
  const e = error as { code?: string; message?: string } | null;
  if (!e) return false;
  return e.code === "PGRST205" || e.code === "42P01" || /promotions.*(does not exist|schema cache)/i.test(e.message ?? "");
}

/**
 * Retry policy for the promotions queries.
 *
 * PostgREST answers 404 for a table that has not been migrated yet, and that request can
 * never start succeeding on a retry. Retrying it is what left /promotions spinning on its
 * loading state for seconds while three identical requests failed. A schema-missing error
 * therefore resolves immediately so the page can render its empty state, while a genuinely
 * transient failure still gets one quick retry.
 */
export function promotionsRetry(failureCount: number, error: unknown): boolean {
  if (promotionsTableMissing(error)) return false;
  return failureCount < 1;
}

export const livePromotionsQuery = queryOptions({
  queryKey: ["promotions", "live"],
  retry: promotionsRetry,
  retryDelay: 400,
  queryFn: async () => {
    const rows = await q<Promotion[]>(
      sb
        .from("promotions")
        .select("*")
        .eq("status", "published")
        .order("priority", { ascending: false })
        .order("created_at", { ascending: false }),
    );
    return sortPromotions(rows.filter((row) => isPromotionLive(row)));
  },
});

export const allPromotionsQuery = queryOptions({
  queryKey: ["promotions", "all"],
  retry: promotionsRetry,
  retryDelay: 400,
  queryFn: () => q<Promotion[]>(sb.from("promotions").select("*").order("created_at", { ascending: false })),
});

export async function savePromotion(
  draft: PromotionDraft,
  options: { id?: string | null; createdBy?: string | null } = {},
): Promise<Promotion> {
  const errors = validatePromotion(draft);
  if (errors.length) throw new Error(errors[0]);

  const payload = toPromotionPayload(draft, options.id ? null : options.createdBy ?? null);

  if (options.id) {
    const rows = await q<Promotion[]>(sb.from("promotions").update(payload).eq("id", options.id).select("*"));
    const saved = rows[0];
    if (!saved) throw new Error("That promotion could not be saved. It may have been deleted.");
    return saved;
  }

  const rows = await q<Promotion[]>(sb.from("promotions").insert(payload).select("*"));
  const created = rows[0];
  if (!created) throw new Error("The promotion was not created. Check your administrator access.");
  return created;
}

export async function deletePromotion(id: string): Promise<void> {
  const { error } = await sb.from("promotions").delete().eq("id", id);
  if (error) throw error;
}
